package app

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base32"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/mail"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/mattn/go-sqlite3"
)

type panelSettings struct {
	Commission float64 `json:"commission"`
	Email      string  `json:"email"`
	NotifyAPI  bool    `json:"notifyApi"`
	Contact    struct {
		Email string `json:"email"`
		Phone string `json:"phone"`
		Hours string `json:"hours"`
	} `json:"contact"`
}

type panelCommand struct {
	Operation     string         `json:"operation"`
	RequestID     string         `json:"requestId"`
	ID            string         `json:"id"`
	Code          string         `json:"code"`
	ItemID        string         `json:"itemId"`
	PartnerID     string         `json:"partnerId"`
	Name          string         `json:"name"`
	Description   string         `json:"description"`
	Price         int64          `json:"price"` // grosze, never trusted from a voucher issuance request
	PartnerAmount int64          `json:"partnerAmount"`
	Months        int            `json:"months"`
	Published     bool           `json:"published"`
	Components    []string       `json:"components"`
	Email         string         `json:"email"`
	RecipientName string         `json:"recipientName"`
	Reason        string         `json:"reason"`
	Note          string         `json:"note"`
	ValidUntil    string         `json:"validUntil"`
	Period        string         `json:"period"`
	Settings      *panelSettings `json:"settings"`
}

type commandError struct {
	Status        int
	Code, Message string
}

func (e *commandError) Error() string { return e.Message }
func invalid(message string) error    { return &commandError{400, "VALIDATION_FAILED", message} }
func conflict(message string) error   { return &commandError{409, "CONFLICT", message} }
func missing() error                  { return &commandError{404, "NOT_FOUND", "Nie znaleziono rekordu w bazie API."} }
func validEmail(value string) bool {
	parsed, err := mail.ParseAddress(value)
	return err == nil && parsed.Address == value && len(value) <= 254
}

var requestIDPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{16,128}$`)
var periodPattern = regexp.MustCompile(`^\d{4}-(0[1-9]|1[0-2])$`)

func (p Panel) Mutate(w http.ResponseWriter, r *http.Request) {
	actor, ok := r.Context().Value(staffContextKey{}).(staffIdentity)
	if !ok {
		panelError(w, 401, "UNAUTHENTICATED", "Zaloguj się do panelu.")
		return
	}
	var command panelCommand
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 65536))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&command); err != nil {
		panelError(w, 400, "BAD_REQUEST", "Nieprawidłowe dane formularza.")
		return
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		panelError(w, 400, "BAD_REQUEST", "Dozwolone jest jedno polecenie JSON.")
		return
	}
	result, err := p.applyCommand(r.Context(), actor, command)
	if err != nil {
		var failure *commandError
		if errors.As(err, &failure) {
			panelError(w, failure.Status, failure.Code, failure.Message)
			return
		}
		var constraint sqlite3.Error
		if errors.As(err, &constraint) && constraint.Code == sqlite3.ErrConstraint {
			panelError(w, 409, "CONFLICT", "Zmiana koliduje z istniejącymi danymi. Odśwież panel.")
			return
		}
		slog.Error("panel command", "operation", command.Operation, "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się zapisać zmiany w bazie API.")
		return
	}
	database, err := p.snapshot(r.Context(), true)
	if err != nil {
		panelError(w, 500, "REFRESH_FAILED", "Zapisano zmianę, ale nie udało się odświeżyć danych. Ponowienie jest bezpieczne.")
		return
	}
	writeJSON(w, 200, record{"data": record{"result": result, "database": database}})
}

func (p Panel) applyCommand(ctx context.Context, actor staffIdentity, c panelCommand) (record, error) {
	if actor.UID == "" || (actor.Role != "admin" && actor.Role != "operator") {
		return nil, &commandError{403, "FORBIDDEN", "Brak uprawnień do zapisu."}
	}
	if !requestIDPattern.MatchString(c.RequestID) {
		return nil, invalid("Nieprawidłowy identyfikator polecenia.")
	}
	if !strings.HasPrefix(c.Operation, "voucher.") && actor.Role != "admin" {
		return nil, &commandError{403, "FORBIDDEN", "Ta operacja wymaga roli administratora."}
	}
	raw, err := json.Marshal(c)
	if err != nil {
		return nil, err
	}
	hash := sha256.Sum256(raw)
	payloadHash := hex.EncodeToString(hash[:])
	tx, err := p.DB.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	var owner, previousHash, previousResult string
	err = tx.QueryRowContext(ctx, "SELECT actor_uid,payload_hash,result FROM admin_commands WHERE request_id=?", c.RequestID).Scan(&owner, &previousHash, &previousResult)
	if err == nil {
		if owner != actor.UID || previousHash != payloadHash {
			return nil, conflict("Ten identyfikator polecenia został już użyty do innych danych.")
		}
		var result record
		if err := json.Unmarshal([]byte(previousResult), &result); err != nil {
			return nil, err
		}
		return result, nil
	}
	if err != sql.ErrNoRows {
		return nil, err
	}
	result, err := executeCommand(ctx, tx, actor, c)
	if err != nil {
		return nil, err
	}
	encoded, err := json.Marshal(result)
	if err != nil {
		return nil, err
	}
	if _, err = tx.ExecContext(ctx, "INSERT INTO admin_commands(request_id,actor_uid,payload_hash,result,at) VALUES(?,?,?,?,?)", c.RequestID, actor.UID, payloadHash, string(encoded), time.Now().UTC().Format(time.RFC3339)); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return result, nil
}

func executeCommand(ctx context.Context, tx *sql.Tx, actor staffIdentity, c panelCommand) (record, error) {
	switch c.Operation {
	case "offer.create", "offer.edit", "package.create":
		return saveOffer(ctx, tx, c)
	case "offer.publish":
		id, err := numericID(c.ID)
		if err != nil {
			return nil, err
		}
		var count int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM offer_items oi JOIN partner_services ps ON ps.id=oi.service_id WHERE oi.offer_id=? AND ps.active=1", id).Scan(&count); err != nil {
			return nil, err
		}
		if count == 0 {
			return nil, conflict("Oferta nie zawiera aktywnych usług.")
		}
		state := "withdrawn"
		if c.Published {
			state = "active"
		}
		result, err := tx.ExecContext(ctx, "UPDATE offers SET status=? WHERE id=?", state, id)
		if err != nil {
			return nil, err
		}
		if n, _ := result.RowsAffected(); n != 1 {
			return nil, missing()
		}
		return record{"id": c.ID}, nil
	case "voucher.issue":
		return issueVoucher(ctx, tx, actor, c)
	case "voucher.cancel", "voucher.extend", "voucher.redeem":
		return changeVoucher(ctx, tx, actor, c)
	case "settings.save":
		if c.Settings == nil {
			return nil, invalid("Brak ustawień.")
		}
		s := c.Settings
		if s.Commission < 0 || s.Commission > 50 || !validEmail(s.Email) || (s.Contact.Email != "" && !validEmail(s.Contact.Email)) || len(s.Contact.Phone) > 20 || utf8.RuneCountInString(s.Contact.Hours) > 80 {
			return nil, invalid("Sprawdź prowizję i dane kontaktowe.")
		}
		raw, err := json.Marshal(s)
		if err != nil {
			return nil, err
		}
		_, err = tx.ExecContext(ctx, "INSERT INTO panel_settings(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value", string(raw))
		return record{}, err
	case "settlement.close":
		if !periodPattern.MatchString(c.Period) {
			return nil, invalid("Nieprawidłowy miesiąc rozliczenia.")
		}
		partners := []string{c.PartnerID}
		if c.PartnerID == "all" {
			partners = []string{"A", "B", "C"}
		}
		for _, partner := range partners {
			if !knownPartner(partner) {
				return nil, invalid("Nieprawidłowy partner.")
			}
			var count int
			if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM redemptions r JOIN partners p ON p.id=r.partner_id WHERE r.month=? AND p.code=? AND r.reverted_at IS NULL", c.Period, partner).Scan(&count); err != nil {
				return nil, err
			}
			if count == 0 {
				continue
			}
			if _, err := tx.ExecContext(ctx, "INSERT INTO settlement_marks(period,partner_code,at,actor_uid) VALUES(?,?,?,?) ON CONFLICT(period,partner_code) DO NOTHING", c.Period, partner, time.Now().UTC().Format(time.RFC3339), actor.UID); err != nil {
				return nil, err
			}
		}
		return record{}, nil
	default:
		return nil, &commandError{501, "NOT_IMPLEMENTED", "Ta operacja nie jest jeszcze obsługiwana przez backend."}
	}
}

func numericID(value string) (int64, error) {
	id, err := strconv.ParseInt(value, 10, 64)
	if err != nil || id < 1 {
		return 0, invalid("Nieprawidłowy identyfikator rekordu.")
	}
	return id, nil
}
func knownPartner(value string) bool { return value == "A" || value == "B" || value == "C" }
func validateOffer(c panelCommand) error {
	if c.Price < 100 || c.Price > 2000000 || c.Months < 1 || c.Months > 36 || utf8.RuneCountInString(strings.TrimSpace(c.Description)) < 20 || utf8.RuneCountInString(strings.TrimSpace(c.Description)) > 300 {
		return invalid("Sprawdź cenę (1–20000 zł), ważność (1–36 miesięcy) i opis (20–300 znaków).")
	}
	return nil
}

type offerPart struct{ ServiceID, Quantity, Amount int64 }

func offerParts(ctx context.Context, tx *sql.Tx, id int64) ([]offerPart, error) {
	rows, err := tx.QueryContext(ctx, "SELECT oi.service_id,oi.quantity,oi.partner_amount FROM offer_items oi JOIN partner_services ps ON ps.id=oi.service_id WHERE oi.offer_id=? AND ps.active=1 ORDER BY oi.id", id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	parts := []offerPart{}
	for rows.Next() {
		var part offerPart
		if err := rows.Scan(&part.ServiceID, &part.Quantity, &part.Amount); err != nil {
			return nil, err
		}
		parts = append(parts, part)
	}
	return parts, rows.Err()
}

func saveOffer(ctx context.Context, tx *sql.Tx, c panelCommand) (record, error) {
	if err := validateOffer(c); err != nil {
		return nil, err
	}
	if c.Operation == "offer.edit" {
		id, err := numericID(c.ID)
		if err != nil {
			return nil, err
		}
		var oldPrice int64
		if err := tx.QueryRowContext(ctx, "SELECT price FROM offers WHERE id=?", id).Scan(&oldPrice); err == sql.ErrNoRows {
			return nil, missing()
		} else if err != nil {
			return nil, err
		}
		if oldPrice <= 0 {
			return nil, conflict("Oferta ma nieprawidłową cenę bazową.")
		}
		if _, err := tx.ExecContext(ctx, "UPDATE offers SET price=?,validity_days=?,description=? WHERE id=?", c.Price, c.Months*30, strings.TrimSpace(c.Description), id); err != nil {
			return nil, err
		}
		// Previously issued vouchers retain their copied amounts.
		_, err = tx.ExecContext(ctx, "UPDATE offer_items SET partner_amount=MAX(1,partner_amount*?/?) WHERE offer_id=?", c.Price, oldPrice, id)
		return record{"id": c.ID}, err
	}
	c.Name = strings.TrimSpace(c.Name)
	if utf8.RuneCountInString(c.Name) < 3 || utf8.RuneCountInString(c.Name) > 120 {
		return nil, invalid("Nazwa musi mieć 3–120 znaków.")
	}
	var existing int
	if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM offers WHERE lower(name)=lower(?)", c.Name).Scan(&existing); err != nil {
		return nil, err
	}
	if existing > 0 {
		return nil, conflict("Oferta o tej nazwie już istnieje.")
	}
	parts := []offerPart{}
	kind := "service"
	if c.Operation == "offer.create" {
		if !knownPartner(c.PartnerID) {
			return nil, invalid("Wybierz partnera A, B lub C.")
		}
		key := make([]byte, 32)
		if _, err := rand.Read(key); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO partners(code,name,api_url,api_key_hash,outbound_api_key) VALUES(?,?,?,?,'') ON CONFLICT(code) DO NOTHING", c.PartnerID, "Partner "+c.PartnerID, "", key); err != nil {
			return nil, err
		}
		var partnerID int64
		if err := tx.QueryRowContext(ctx, "SELECT id FROM partners WHERE code=?", c.PartnerID).Scan(&partnerID); err != nil {
			return nil, err
		}
		amount := c.PartnerAmount
		if amount == 0 {
			var value string
			commission := 0.0
			if err := tx.QueryRowContext(ctx, "SELECT value FROM panel_settings WHERE id=1").Scan(&value); err == nil {
				var settings panelSettings
				if err := json.Unmarshal([]byte(value), &settings); err != nil {
					return nil, err
				}
				commission = settings.Commission
			} else if err != sql.ErrNoRows {
				return nil, err
			}
			amount = int64(float64(c.Price) * (1 - commission/100))
		}
		if amount < 1 || amount > c.Price {
			return nil, invalid("Kwota dla partnera musi być dodatnia i nie może przekraczać ceny.")
		}
		result, err := tx.ExecContext(ctx, "INSERT INTO partner_services(partner_id,external_id,name,price,active) VALUES(?,?,?,?,1)", partnerID, "manual-"+c.RequestID, c.Name, c.Price)
		if err != nil {
			return nil, err
		}
		serviceID, err := result.LastInsertId()
		if err != nil {
			return nil, err
		}
		parts = append(parts, offerPart{serviceID, 1, amount})
	} else {
		kind = "package"
		if len(c.Components) < 2 || len(c.Components) > 30 {
			return nil, invalid("Pakiet musi zawierać 2–30 usług.")
		}
		total := int64(0)
		seen := map[int64]bool{}
		for _, value := range c.Components {
			id, err := numericID(value)
			if err != nil {
				return nil, err
			}
			if seen[id] {
				return nil, invalid("Usługa występuje w pakiecie więcej niż raz.")
			}
			seen[id] = true
			var price int64
			var componentKind string
			if err := tx.QueryRowContext(ctx, "SELECT price,kind FROM offers WHERE id=?", id).Scan(&price, &componentKind); err == sql.ErrNoRows {
				return nil, missing()
			} else if err != nil {
				return nil, err
			}
			if componentKind != "service" {
				return nil, invalid("Pakiet może zawierać wyłącznie pojedyncze usługi.")
			}
			items, err := offerParts(ctx, tx, id)
			if err != nil {
				return nil, err
			}
			if len(items) == 0 {
				return nil, conflict("Jedna z ofert nie ma aktywnych usług.")
			}
			parts = append(parts, items...)
			total += price
		}
		if c.Price >= total {
			return nil, invalid("Cena pakietu musi być niższa od sumy usług.")
		}
		for i := range parts {
			parts[i].Amount = parts[i].Amount * c.Price / total
			if parts[i].Amount < 1 {
				return nil, invalid("Cena pakietu jest zbyt niska dla wybranych usług.")
			}
		}
	}
	result, err := tx.ExecContext(ctx, "INSERT INTO offers(name,description,kind,status,price,validity_days) VALUES(?,?,?,'draft',?,?)", c.Name, strings.TrimSpace(c.Description), kind, c.Price, c.Months*30)
	if err != nil {
		return nil, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	for _, part := range parts {
		if _, err := tx.ExecContext(ctx, "INSERT INTO offer_items(offer_id,service_id,quantity,partner_amount) VALUES(?,?,?,?)", id, part.ServiceID, part.Quantity, part.Amount); err != nil {
			return nil, err
		}
	}
	return record{"id": strconv.FormatInt(id, 10)}, nil
}

func addMonths(date time.Time, months int) time.Time {
	first := time.Date(date.Year(), date.Month()+time.Month(months), 1, 0, 0, 0, 0, date.Location())
	day := min(date.Day(), first.AddDate(0, 1, -1).Day())
	return first.AddDate(0, 0, day-1)
}
func voucherCode() (string, error) {
	bytes := make([]byte, 10)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	value := base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(bytes)
	return "VD-" + value[:4] + "-" + value[4:8] + "-" + value[8:12] + "-" + value[12:], nil
}
func event(ctx context.Context, tx *sql.Tx, voucherID int64, actor, operation, from, to, note string) error {
	_, err := tx.ExecContext(ctx, "INSERT INTO voucher_events(voucher_id,actor,operation,from_state,to_state,note) VALUES(?,?,?,?,?,?)", voucherID, "operator:"+actor, operation, from, to, note)
	return err
}

func issueVoucher(ctx context.Context, tx *sql.Tx, actor staffIdentity, c panelCommand) (record, error) {
	id, err := numericID(c.ID)
	if err != nil {
		return nil, err
	}
	if !validEmail(strings.TrimSpace(c.Email)) || utf8.RuneCountInString(strings.TrimSpace(c.RecipientName)) < 3 || utf8.RuneCountInString(c.RecipientName) > 120 || utf8.RuneCountInString(strings.TrimSpace(c.Reason)) < 3 || utf8.RuneCountInString(c.Reason) > 300 || utf8.RuneCountInString(c.Note) > 1000 || c.Months < 1 || c.Months > 36 {
		return nil, invalid("Sprawdź odbiorcę, e-mail, powód oraz ważność vouchera.")
	}
	var price int64
	if err := tx.QueryRowContext(ctx, "SELECT price FROM offers WHERE id=?", id).Scan(&price); err == sql.ErrNoRows {
		return nil, missing()
	} else if err != nil {
		return nil, err
	}
	parts, err := offerParts(ctx, tx, id)
	if err != nil {
		return nil, err
	}
	count := int64(0)
	for _, part := range parts {
		count += part.Quantity
	}
	if count < 1 || count > 100 {
		return nil, conflict("Oferta musi zawierać 1–100 aktywnych pozycji.")
	}
	result, err := tx.ExecContext(ctx, "INSERT INTO orders(offer_id,quantity,unit_price,email,recipient_name,status) VALUES(?,1,?,?,?,'pending')", id, price, strings.TrimSpace(c.Email), strings.TrimSpace(c.RecipientName))
	if err != nil {
		return nil, err
	}
	orderID, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx, "INSERT INTO manual_issues(order_id,buyer_name,reason,actor_uid,note) VALUES(?,?,?,?,?)", orderID, strings.TrimSpace(c.RecipientName), strings.TrimSpace(c.Reason), actor.UID, c.Note); err != nil {
		return nil, err
	}
	code, err := voucherCode()
	if err != nil {
		return nil, err
	}
	zone, err := time.LoadLocation("Europe/Warsaw")
	if err != nil {
		return nil, err
	}
	until := addMonths(time.Now().In(zone), c.Months).Format("2006-01-02")
	result, err = tx.ExecContext(ctx, "INSERT INTO vouchers(code,order_id,valid_until) VALUES(?,?,?)", code, orderID, until)
	if err != nil {
		return nil, err
	}
	voucherID, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	for _, part := range parts {
		for i := int64(0); i < part.Quantity; i++ {
			if _, err := tx.ExecContext(ctx, "INSERT INTO voucher_items(voucher_id,partner_id,service_id,partner_amount,state) SELECT ?,partner_id,id,?,'available' FROM partner_services WHERE id=?", voucherID, part.Amount, part.ServiceID); err != nil {
				return nil, err
			}
		}
	}
	if err := event(ctx, tx, voucherID, actor.UID, "manual", "", "available", c.Reason); err != nil {
		return nil, err
	}
	return record{"code": code}, nil
}

func changeVoucher(ctx context.Context, tx *sql.Tx, actor staffIdentity, c panelCommand) (record, error) {
	var id int64
	var until string
	var cancelled sql.NullTime
	if err := tx.QueryRowContext(ctx, "SELECT id,valid_until,cancelled_at FROM vouchers WHERE code=?", c.Code).Scan(&id, &until, &cancelled); err == sql.ErrNoRows {
		return nil, missing()
	} else if err != nil {
		return nil, err
	}
	if cancelled.Valid {
		return nil, conflict("Voucher jest anulowany.")
	}
	zone, err := time.LoadLocation("Europe/Warsaw")
	if err != nil {
		return nil, err
	}
	now := time.Now().In(zone)
	switch c.Operation {
	case "voucher.cancel":
		if utf8.RuneCountInString(strings.TrimSpace(c.Reason)) < 3 || utf8.RuneCountInString(c.Reason) > 300 {
			return nil, invalid("Podaj powód anulowania.")
		}
		var bookings, open int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM bookings b JOIN voucher_items i ON i.id=b.item_id WHERE i.voucher_id=? AND b.status IN ('confirmed','uncertain')", id).Scan(&bookings); err != nil {
			return nil, err
		}
		if bookings > 0 {
			return nil, conflict("Najpierw anuluj aktywne rezerwacje u partnera; zewnętrzne anulowanie nie jest jeszcze podłączone.")
		}
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM voucher_items WHERE voucher_id=? AND state IN ('available','booked','expired')", id).Scan(&open); err != nil {
			return nil, err
		}
		if open == 0 {
			return nil, conflict("Voucher nie ma pozycji do anulowania.")
		}
		if _, err := tx.ExecContext(ctx, "UPDATE vouchers SET cancelled_at=CURRENT_TIMESTAMP WHERE id=?", id); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, "UPDATE voucher_items SET state='cancelled' WHERE voucher_id=? AND state IN ('available','booked','expired')", id); err != nil {
			return nil, err
		}
	case "voucher.extend":
		date, err := time.ParseInLocation("2006-01-02", until, zone)
		if err != nil {
			return nil, err
		}
		today, _ := time.ParseInLocation("2006-01-02", now.Format("2006-01-02"), zone)
		base := date
		if today.After(base) {
			base = today
		}
		if c.ValidUntil != "" {
			date, err = time.ParseInLocation("2006-01-02", c.ValidUntil, zone)
			if err != nil {
				return nil, invalid("Nieprawidłowa data ważności.")
			}
		} else {
			if c.Months < 1 || c.Months > 36 {
				return nil, invalid("Wybierz okres od 1 do 36 miesięcy.")
			}
			date = addMonths(base, c.Months)
		}
		if !date.After(base) {
			return nil, invalid("Nowa data musi być późniejsza od obecnej ważności i dzisiejszej daty.")
		}
		c.ValidUntil = date.Format("2006-01-02")
		if _, err := tx.ExecContext(ctx, "UPDATE vouchers SET valid_until=? WHERE id=?", c.ValidUntil, id); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, "UPDATE voucher_items SET state='available' WHERE voucher_id=? AND state='expired'", id); err != nil {
			return nil, err
		}
	case "voucher.redeem":
		if until < now.Format("2006-01-02") {
			return nil, conflict("Voucher wygasł.")
		}
		itemID, err := numericID(c.ItemID)
		if err != nil {
			return nil, err
		}
		var state, partnerCode string
		var partnerID, amount int64
		if err := tx.QueryRowContext(ctx, "SELECT i.state,i.partner_id,i.partner_amount,p.code FROM voucher_items i JOIN partners p ON p.id=i.partner_id WHERE i.id=? AND i.voucher_id=?", itemID, id).Scan(&state, &partnerID, &amount, &partnerCode); err == sql.ErrNoRows {
			return nil, missing()
		} else if err != nil {
			return nil, err
		}
		if state != "available" && state != "booked" {
			return nil, conflict("Ta pozycja nie może zostać zrealizowana ponownie.")
		}
		var marks int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM settlement_marks WHERE period=? AND partner_code=?", now.Format("2006-01"), partnerCode).Scan(&marks); err != nil {
			return nil, err
		}
		if marks > 0 {
			return nil, conflict("Zestawienie tego partnera za bieżący miesiąc jest już zamknięte.")
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO redemptions(item_id,partner_id,amount,month,idempotency_key) VALUES(?,?,?,?,?)", itemID, partnerID, amount, now.Format("2006-01"), "admin:"+c.RequestID); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, "UPDATE voucher_items SET state='redeemed' WHERE id=?", itemID); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, "UPDATE bookings SET status='ended' WHERE item_id=? AND status IN ('confirmed','uncertain')", itemID); err != nil {
			return nil, err
		}
	}
	note := c.Reason
	if c.Operation == "voucher.extend" {
		note = "Przedłużono ważność do " + c.ValidUntil
	}
	if c.Operation == "voucher.redeem" {
		note = fmt.Sprintf("Zrealizowano pozycję %s", c.ItemID)
	}
	if err := event(ctx, tx, id, actor.UID, c.Operation, "", "", note); err != nil {
		return nil, err
	}
	return record{"code": c.Code}, nil
}
