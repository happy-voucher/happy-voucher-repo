package app

// Read-only adapter between the backend's SQLite schema and the panel's
// existing view model. Business mutations remain in the original controllers.
import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strconv"
	"time"
)

type staffIdentity struct{ UID, Role string }
type staffContextKey struct{}

type Panel struct{ DB *sql.DB }
type record = map[string]any

func readRows(ctx context.Context, tx *sql.Tx, query string) ([]record, error) {
	rows, err := tx.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	columns, err := rows.Columns()
	if err != nil {
		return nil, err
	}
	result := []record{}
	for rows.Next() {
		values := make([]any, len(columns))
		refs := make([]any, len(columns))
		for i := range refs {
			refs[i] = &values[i]
		}
		if err := rows.Scan(refs...); err != nil {
			return nil, err
		}
		item := record{}
		for i, column := range columns {
			switch v := values[i].(type) {
			case []byte:
				item[column] = string(v)
			case time.Time:
				item[column] = v.UTC().Format(time.RFC3339)
			default:
				item[column] = v
			}
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func textField(row record, key string) string {
	if row[key] == nil {
		return ""
	}
	return fmt.Sprint(row[key])
}
func num(row record, key string) float64 {
	v, _ := strconv.ParseFloat(textField(row, key), 64)
	return v
}
func rowIndex(rows []record) map[string]record {
	index := map[string]record{}
	for _, row := range rows {
		index[textField(row, "id")] = row
	}
	return index
}
func partnerCode(partners map[string]record, id string) string {
	return textField(partners[id], "code")
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
func panelError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, record{"error": record{"code": code, "message": message}})
}

// Staff authenticates signed Firebase tokens and checks the server-side role.
func (p Panel) Staff(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if FirebaseAuth == nil {
			panelError(w, 503, "AUTH_UNAVAILABLE", "Logowanie na serwerze nie jest skonfigurowane.")
			return
		}
		const prefix = "Bearer "
		header := r.Header.Get("Authorization")
		if len(header) <= len(prefix) || header[:len(prefix)] != prefix {
			panelError(w, 401, "UNAUTHENTICATED", "Zaloguj się do panelu.")
			return
		}
		user, err := FirebaseAuth.VerifyIDToken(r.Context(), header[len(prefix):])
		if err != nil {
			panelError(w, 401, "UNAUTHENTICATED", "Sesja wygasła lub token jest nieprawidłowy.")
			return
		}
		if err := EnsureOwnerStaff(r.Context(), user); err != nil {
			slog.Error("staff bootstrap", "error", err)
			panelError(w, 500, "INTERNAL", "Nie udało się sprawdzić uprawnień.")
			return
		}
		var role string
		err = p.DB.QueryRowContext(r.Context(), "SELECT role FROM staff WHERE uid = ?", user.UID).Scan(&role)
		if err != nil || (role != "admin" && role != "operator") {
			panelError(w, 403, "FORBIDDEN", "Konto nie ma roli operatora ani administratora w backendzie.")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), staffContextKey{}, staffIdentity{UID: user.UID, Role: role})))
	})
}

func (p Panel) snapshot(ctx context.Context, private bool) (record, error) {
	tx, err := p.DB.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	queries := map[string]string{
		"partners":    "SELECT id, code, name, api_url FROM partners ORDER BY id",
		"services":    "SELECT id, partner_id, name, price, active FROM partner_services ORDER BY id",
		"offers":      "SELECT * FROM offers ORDER BY id",
		"offer_items": "SELECT * FROM offer_items ORDER BY id",
	}
	if private {
		for _, table := range []string{"orders", "vouchers", "voucher_items", "bookings", "redemptions", "voucher_events"} {
			queries[table] = "SELECT * FROM " + table + " ORDER BY id"
		}
	} else {
		queries["offers"] = "SELECT * FROM offers WHERE status = 'active' ORDER BY id"
	}
	data := map[string][]record{}
	for name, query := range queries {
		data[name], err = readRows(ctx, tx, query)
		if err != nil {
			return nil, err
		}
	}
	partners := rowIndex(data["partners"])
	services := rowIndex(data["services"])
	offers := rowIndex(data["offers"])
	orders := rowIndex(data["orders"])
	manual := map[string]record{}
	settings := record{"commission": 0, "email": "", "notifyApi": false}
	var settingsJSON string
	if err := tx.QueryRowContext(ctx, "SELECT value FROM panel_settings WHERE id=1").Scan(&settingsJSON); err == nil {
		if err := json.Unmarshal([]byte(settingsJSON), &settings); err != nil {
			return nil, err
		}
	} else if err != sql.ErrNoRows {
		return nil, err
	}
	marks := record{}
	if private {
		rows, err := readRows(ctx, tx, "SELECT order_id AS id, buyer_name, reason, actor_uid, note FROM manual_issues")
		if err != nil {
			return nil, err
		}
		manual = rowIndex(rows)
		rows, err = readRows(ctx, tx, "SELECT period, partner_code, at, actor_uid FROM settlement_marks")
		if err != nil {
			return nil, err
		}
		for _, row := range rows {
			marks[textField(row, "period")+"|"+textField(row, "partner_code")] = record{"at": row["at"], "by": row["actor_uid"]}
		}
	}
	vouchers := rowIndex(data["vouchers"])
	voucherItems := rowIndex(data["voucher_items"])
	partnerViews := []record{}
	for _, row := range data["partners"] {
		partnerViews = append(partnerViews, record{
			"id": row["code"], "name": row["name"], "type": "", "address": "",
			"apiUrl": row["api_url"], "status": "unknown", "latencyMs": nil,
			"lastMinAgo": 0, "errors": []record{},
		})
	}
	catalog := []record{}
	for _, row := range data["offers"] {
		id := textField(row, "id")
		kind := "single"
		if row["kind"] == "package" {
			kind = "package"
		}
		included := []record{}
		regular := 0.0
		for _, item := range data["offer_items"] {
			if textField(item, "offer_id") != id {
				continue
			}
			service := services[textField(item, "service_id")]
			included = append(included, record{
				"serviceId": textField(service, "id"),
				"partnerId": partnerCode(partners, textField(service, "partner_id")),
				"name":      service["name"], "quantity": item["quantity"],
			})
			regular += num(service, "price") * num(item, "quantity") / 100
		}
		view := record{
			"id": id, "sku": "O-" + id, "name": row["name"], "description": row["description"],
			"type": kind, "price": num(row, "price") / 100, "published": row["status"] == "active",
			"validityDays": row["validity_days"], "validityMonths": num(row, "validity_days") / 30,
			"components": []string{}, "includedServices": included, "regularPrice": regular,
		}
		if len(included) > 0 && kind == "single" {
			view["partnerId"] = included[0]["partnerId"]
		}
		catalog = append(catalog, view)
	}
	result := record{
		"generatedAt": time.Now().UTC().Format(time.RFC3339), "partners": partnerViews, "catalog": catalog,
		"vouchers": []record{}, "orders": []record{}, "bookings": []record{}, "settlements": marks,
		"settings": settings,
		"mode":     "api", "readOnly": false,
		"notice": "Zmiany katalogu, voucherów i ustawień zapisują się w SQLite. Płatności, wysyłka e-mail i integracje rezerwacyjne partnerów nie są jeszcze podłączone.",
	}
	if !private {
		return result, tx.Commit()
	}
	bookingViews := []record{}
	for _, row := range data["bookings"] {
		item := voucherItems[textField(row, "item_id")]
		voucher := vouchers[textField(item, "voucher_id")]
		state := map[string]string{"confirmed": "confirmed", "uncertain": "pending", "failed": "unavailable", "ended": "cancelled"}[textField(row, "status")]
		if item["state"] == "redeemed" && row["status"] == "ended" {
			state = "used"
		}
		ref := textField(row, "partner_booking_ref")
		if ref == "" {
			ref = "D-" + textField(row, "id")
		}
		bookingViews = append(bookingViews, record{
			"ref": ref, "voucherCode": voucher["code"], "serviceId": textField(item, "id"),
			"partnerId": partnerCode(partners, textField(item, "partner_id")),
			"service":   services[textField(item, "service_id")]["name"], "at": textField(row, "starts_at"), "status": state,
		})
	}
	voucherViews := []record{}
	for _, row := range data["vouchers"] {
		id := textField(row, "id")
		zone, err := time.LoadLocation("Europe/Warsaw")
		if err != nil {
			return nil, err
		}
		validDate, err := time.ParseInLocation("2006-01-02", textField(row, "valid_until"), zone)
		if err != nil {
			return nil, err
		}
		order := orders[textField(row, "order_id")]
		offer := offers[textField(order, "offer_id")]
		itemViews := []record{}
		partnerIDs := []string{}
		for _, item := range data["voucher_items"] {
			if textField(item, "voucher_id") != id {
				continue
			}
			itemID := textField(item, "id")
			partner := partnerCode(partners, textField(item, "partner_id"))
			found := false
			for _, existing := range partnerIDs {
				if existing == partner {
					found = true
				}
			}
			if !found {
				partnerIDs = append(partnerIDs, partner)
			}
			state := "available"
			if item["state"] == "booked" {
				state = "reserved"
			}
			if item["state"] == "redeemed" {
				state = "used"
			}
			view := record{
				"id": itemID, "catalogId": textField(offer, "id"), "partnerId": partner,
				"name": services[textField(item, "service_id")]["name"], "regular": num(item, "partner_amount") / 100, "status": state,
				"partnerAmount": num(item, "partner_amount") / 100,
			}
			for _, booking := range bookingViews {
				if booking["serviceId"] == itemID && (booking["status"] == "confirmed" || booking["status"] == "pending") {
					view["bookingRef"], view["bookingAt"] = booking["ref"], booking["at"]
				}
			}
			for _, redemption := range data["redemptions"] {
				if textField(redemption, "item_id") == itemID && redemption["reverted_at"] == nil {
					view["usedAt"] = redemption["redeemed_at"]
				}
			}
			itemViews = append(itemViews, view)
		}
		events := []record{}
		for _, event := range data["voucher_events"] {
			if textField(event, "voucher_id") == id {
				events = append(events, record{"ts": event["at"], "kind": event["operation"], "text": textField(event, "note")})
			}
		}
		kind := "single"
		if offer["kind"] == "package" {
			kind = "package"
		}
		view := record{
			"code": row["code"], "catalogId": textField(offer, "id"), "name": offer["name"], "type": kind,
			"value": num(order, "unit_price") / 100, "buyer": record{"name": "", "email": order["email"]},
			"recipient": record{"name": textField(order, "recipient_name")}, "createdAt": order["created_at"],
			"validUntil": validDate.AddDate(0, 0, 1).Add(-time.Second).Format(time.RFC3339), "orderNo": textField(order, "id"),
			"partners": partnerIDs, "services": itemViews, "events": events,
		}
		if row["cancelled_at"] != nil {
			view["cancelledAt"] = row["cancelled_at"]
		}
		if issue, ok := manual[textField(row, "order_id")]; ok {
			view["buyer"] = record{"name": issue["buyer_name"], "email": order["email"]}
			view["manual"] = record{"reason": issue["reason"], "by": issue["actor_uid"], "note": issue["note"]}
			delete(view, "orderNo")
		}
		voucherViews = append(voucherViews, view)
	}
	orderViews := []record{}
	for _, row := range data["orders"] {
		id := textField(row, "id")
		if _, ok := manual[id]; ok {
			continue
		}
		offer := offers[textField(row, "offer_id")]
		codes := []string{}
		for _, voucher := range data["vouchers"] {
			if textField(voucher, "order_id") == id {
				codes = append(codes, textField(voucher, "code"))
			}
		}
		orderViews = append(orderViews, record{
			"id": id, "number": id, "customer": record{"name": "", "email": row["email"]},
			"amount": num(row, "unit_price") * num(row, "quantity") / 100, "createdAt": row["created_at"],
			"method": "", "txId": "", "payment": record{"status": row["status"], "log": []record{}},
			"items": []record{{"catalogId": textField(offer, "id"), "name": offer["name"], "qty": row["quantity"], "price": num(row, "unit_price") / 100}}, "voucherCodes": codes,
		})
	}
	result["vouchers"], result["orders"], result["bookings"] = voucherViews, orderViews, bookingViews
	return result, tx.Commit()
}

func (p Panel) Bootstrap(w http.ResponseWriter, r *http.Request) {
	data, err := p.snapshot(r.Context(), true)
	if err != nil {
		slog.Error("panel snapshot", "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się pobrać danych z bazy API.")
		return
	}
	writeJSON(w, 200, record{"data": data})
}

func (p Panel) Catalog(w http.ResponseWriter, r *http.Request) {
	data, err := p.snapshot(r.Context(), false)
	if err != nil {
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się pobrać katalogu.")
		return
	}
	slugs := map[string]string{"A": "masaz", "B": "fitness", "C": "hotel"}
	items, partners := []record{}, []record{}
	for _, partner := range data["partners"].([]record) {
		partners = append(partners, record{"id": slugs[textField(partner, "id")], "name": partner["name"], "address": ""})
	}
	for _, offer := range data["catalog"].([]record) {
		components := []record{}
		for _, service := range offer["includedServices"].([]record) {
			components = append(components, record{"partnerId": slugs[textField(service, "partnerId")], "short": service["name"], "service": service["name"]})
		}
		items = append(items, record{
			"id": offer["id"], "type": offer["type"], "name": offer["name"], "description": offer["description"],
			"price": offer["price"], "validityMonths": offer["validityMonths"], "validityDays": offer["validityDays"],
			"partnerId": slugs[textField(offer, "partnerId")], "components": components,
			"regularPrice": offer["regularPrice"],
		})
	}
	settings := data["settings"].(record)
	writeJSON(w, 200, record{"data": record{"items": items, "partners": partners, "mode": "api", "contact": settings["contact"]}})
}
