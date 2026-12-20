package app

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func commandPanel(t *testing.T) Panel {
	database := panelDatabase(t)
	database.SetMaxOpenConns(1) // Same single-writer policy as run.Open in the server.
	if _, err := database.Exec("PRAGMA foreign_keys=ON"); err != nil {
		t.Fatal(err)
	}
	return Panel{DB: database}
}

var testAdmin = staffIdentity{UID: "owner-uid", Role: "admin"}

func offerCommand(key, name, partner string) panelCommand {
	return panelCommand{Operation: "offer.create", RequestID: key, Name: name, PartnerID: partner, Price: 20000, PartnerAmount: 15000, Months: 6, Description: "Opis uslugi spelniajacy wymagania formularza."}
}
func mustCommand(t *testing.T, p Panel, c panelCommand) record {
	t.Helper()
	result, err := p.applyCommand(context.Background(), testAdmin, c)
	if err != nil {
		t.Fatalf("%s: %v", c.Operation, err)
	}
	return result
}
func requireFailure(t *testing.T, err error, status int) {
	t.Helper()
	var failure *commandError
	if !errors.As(err, &failure) || failure.Status != status {
		t.Fatalf("expected HTTP %d, got %v", status, err)
	}
}
func scalar(t *testing.T, database *sql.DB, query string, args ...any) int64 {
	t.Helper()
	var value int64
	if err := database.QueryRow(query, args...).Scan(&value); err != nil {
		t.Fatal(err)
	}
	return value
}
func issued(t *testing.T, p Panel, id string, key string) string {
	t.Helper()
	return mustCommand(t, p, panelCommand{Operation: "voucher.issue", RequestID: key, ID: id, Email: "client@example.com", RecipientName: "Jan Kowalski", Months: 6, Reason: "Rekompensata", Price: 1})["code"].(string)
}

func TestPanelWriteLifecyclePersistsServerPricesAndIsIdempotent(t *testing.T) {
	p := commandPanel(t)
	command := offerCommand("create-service-0001", "Masaz testowy", "A")
	result := mustCommand(t, p, command)
	again := mustCommand(t, p, command)
	if fmt.Sprint(result["id"]) != fmt.Sprint(again["id"]) {
		t.Fatal("retry created a different offer")
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM offers") != 1 {
		t.Fatal("duplicate offer")
	}
	command.Price = 21000
	_, err := p.applyCommand(context.Background(), testAdmin, command)
	requireFailure(t, err, 409)
	public := httptest.NewRecorder()
	p.Catalog(public, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if strings.Contains(public.Body.String(), "Masaz testowy") {
		t.Fatal("draft offer published")
	}
	id := result["id"].(string)
	mustCommand(t, p, panelCommand{Operation: "offer.publish", RequestID: "publish-service-001", ID: id, Published: true})
	public = httptest.NewRecorder()
	p.Catalog(public, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if !strings.Contains(public.Body.String(), "Masaz testowy") {
		t.Fatal("published offer missing")
	}
	code := issued(t, p, id, "issue-voucher-0001")
	if scalar(t, p.DB, "SELECT unit_price FROM orders") != 20000 {
		t.Fatal("client supplied price was trusted")
	}
	data, err := p.snapshot(context.Background(), true)
	if err != nil {
		t.Fatal(err)
	}
	if len(data["orders"].([]record)) != 0 {
		t.Fatal("manual issuance counted as a purchase")
	}
	vouchers := data["vouchers"].([]record)
	if len(vouchers) != 1 || vouchers[0]["code"] != code || vouchers[0]["value"] != float64(200) || vouchers[0]["manual"] == nil {
		t.Fatalf("wrong voucher: %#v", vouchers)
	}
	file := ""
	if err := p.DB.QueryRow("SELECT file FROM pragma_database_list WHERE name='main'").Scan(&file); err != nil {
		t.Fatal(err)
	}
	other, err := sql.Open("sqlite3", file)
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()
	reloaded, err := (Panel{DB: other}).snapshot(context.Background(), true)
	if err != nil {
		t.Fatal(err)
	}
	if len(reloaded["vouchers"].([]record)) != 1 {
		t.Fatal("voucher did not survive a new database connection")
	}
}

func TestPanelInvalidCommandRollsBackEveryTable(t *testing.T) {
	p := commandPanel(t)
	command := offerCommand("invalid-service-001", "Usluga niepoprawna", "A")
	command.PartnerAmount = 30000
	_, err := p.applyCommand(context.Background(), testAdmin, command)
	requireFailure(t, err, 400)
	for _, table := range []string{"partners", "partner_services", "offers", "offer_items", "admin_commands"} {
		if scalar(t, p.DB, "SELECT COUNT(*) FROM "+table) != 0 {
			t.Fatalf("partial write in %s", table)
		}
	}
	_, err = p.applyCommand(context.Background(), testAdmin, panelCommand{Operation: "voucher.issue", RequestID: "unknown-voucher-001", ID: "999", Email: "client@example.com", RecipientName: "Jan Kowalski", Months: 6, Reason: "Rekompensata"})
	requireFailure(t, err, 404)
	if scalar(t, p.DB, "SELECT COUNT(*) FROM orders") != 0 {
		t.Fatal("orphan order")
	}
}

func TestPanelRedeemsOnlyOnceAndFreezesIssuedAmounts(t *testing.T) {
	p := commandPanel(t)
	id := mustCommand(t, p, offerCommand("create-redeem-0001", "Masaz do realizacji", "A"))["id"].(string)
	code := issued(t, p, id, "issue-redeem-00001")
	edit := panelCommand{Operation: "offer.edit", RequestID: "edit-redeem-000001", ID: id, Price: 30000, Months: 12, Description: "Nowy opis oferty z poprawna dlugoscia."}
	mustCommand(t, p, edit)
	if scalar(t, p.DB, "SELECT partner_amount FROM voucher_items") != 15000 || scalar(t, p.DB, "SELECT unit_price FROM orders") != 20000 {
		t.Fatal("issued terms changed with offer")
	}
	if scalar(t, p.DB, "SELECT partner_amount FROM offer_items") != 22500 {
		t.Fatal("new offer amount not updated proportionally")
	}
	itemID := scalar(t, p.DB, "SELECT id FROM voucher_items")
	redeem := panelCommand{Operation: "voucher.redeem", RequestID: "redeem-item-000001", Code: code, ItemID: fmt.Sprint(itemID)}
	mustCommand(t, p, redeem)
	mustCommand(t, p, redeem)
	if scalar(t, p.DB, "SELECT COUNT(*) FROM redemptions") != 1 || scalar(t, p.DB, "SELECT amount FROM redemptions") != 15000 {
		t.Fatal("duplicate or repriced redemption")
	}
	redeem.RequestID = "redeem-item-000002"
	_, err := p.applyCommand(context.Background(), testAdmin, redeem)
	requireFailure(t, err, 409)
}

func TestPanelCancellationDoesNotPretendToCancelPartnerBookings(t *testing.T) {
	p := commandPanel(t)
	id := mustCommand(t, p, offerCommand("cancel-create-0001", "Usluga do anulowania", "A"))["id"].(string)
	code := issued(t, p, id, "cancel-issue-00001")
	if _, err := p.DB.Exec("INSERT INTO bookings(item_id,by_partner,status) SELECT id,1,'confirmed' FROM voucher_items"); err != nil {
		t.Fatal(err)
	}
	command := panelCommand{Operation: "voucher.cancel", RequestID: "cancel-voucher-001", Code: code, Reason: "Rezygnacja klienta"}
	_, err := p.applyCommand(context.Background(), testAdmin, command)
	requireFailure(t, err, 409)
	if scalar(t, p.DB, "SELECT COUNT(*) FROM vouchers WHERE cancelled_at IS NOT NULL") != 0 {
		t.Fatal("voucher partially cancelled")
	}
	if _, err := p.DB.Exec("UPDATE bookings SET status='ended'"); err != nil {
		t.Fatal(err)
	}
	mustCommand(t, p, command)
	if scalar(t, p.DB, "SELECT COUNT(*) FROM voucher_items WHERE state='cancelled'") != 1 {
		t.Fatal("available item not cancelled")
	}
	_, err = p.applyCommand(context.Background(), testAdmin, panelCommand{Operation: "voucher.extend", RequestID: "cancel-extend-0001", Code: code, Months: 3})
	requireFailure(t, err, 409)
}

func TestPanelPackagesCopyTheirServices(t *testing.T) {
	p := commandPanel(t)
	first := mustCommand(t, p, offerCommand("package-first-001", "Pierwsza usluga", "A"))["id"].(string)
	second := mustCommand(t, p, offerCommand("package-second-01", "Druga usluga", "B"))["id"].(string)
	result := mustCommand(t, p, panelCommand{Operation: "package.create", RequestID: "package-create-001", Name: "Pakiet testowy", Description: "Pakiet skladajacy sie z dwoch uslug.", Price: 35000, Months: 12, Components: []string{first, second}})
	id := result["id"].(string)
	code := issued(t, p, id, "package-issue-0001")
	if scalar(t, p.DB, "SELECT COUNT(*) FROM voucher_items i JOIN vouchers v ON v.id=i.voucher_id WHERE v.code=?", code) != 2 {
		t.Fatal("package services missing")
	}
	if scalar(t, p.DB, "SELECT SUM(partner_amount) FROM voucher_items") != 26250 {
		t.Fatal("package payout allocation incorrect")
	}
}

func TestPanelAuthorizationAndUnknownFields(t *testing.T) {
	p := commandPanel(t)
	command := offerCommand("forbidden-create-1", "Usluga bez uprawnien", "A")
	_, err := p.applyCommand(context.Background(), staffIdentity{UID: "operator", Role: "operator"}, command)
	requireFailure(t, err, 403)
	_, err = p.applyCommand(context.Background(), staffIdentity{}, command)
	requireFailure(t, err, 403)
	for _, test := range []struct {
		actor  *staffIdentity
		body   string
		status int
	}{
		{nil, `{}`, 401},
		{&testAdmin, `{"operation":"offer.create","requestId":"valid-request-0001","unexpected_snapshot":{}}`, 400},
		{&testAdmin, `{} {}`, 400},
	} {
		request := httptest.NewRequest(http.MethodPost, "/api/admin/actions", strings.NewReader(test.body))
		if test.actor != nil {
			request = request.WithContext(context.WithValue(request.Context(), staffContextKey{}, *test.actor))
		}
		response := httptest.NewRecorder()
		p.Mutate(response, request)
		if response.Code != test.status {
			t.Fatalf("expected %d got %d: %s", test.status, response.Code, response.Body.String())
		}
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM offers") != 0 {
		t.Fatal("unauthorized write succeeded")
	}
}

func TestPanelSettingsAndMutationHTTPResponse(t *testing.T) {
	p := commandPanel(t)
	settings := &panelSettings{Commission: 10, Email: "internal@example.com"}
	settings.Contact.Email = "public@example.com"
	command := panelCommand{Operation: "settings.save", RequestID: "save-settings-0001", Settings: settings}
	raw, _ := json.Marshal(command)
	request := httptest.NewRequest(http.MethodPost, "/api/admin/actions", strings.NewReader(string(raw))).WithContext(context.WithValue(context.Background(), staffContextKey{}, testAdmin))
	response := httptest.NewRecorder()
	p.Mutate(response, request)
	if response.Code != 200 || !strings.Contains(response.Body.String(), `"readOnly":false`) {
		t.Fatalf("mutation response: %s", response.Body.String())
	}
	create := offerCommand("settings-offer-001", "Usluga z prowizja", "A")
	create.PartnerAmount = 0
	mustCommand(t, p, create)
	if scalar(t, p.DB, "SELECT partner_amount FROM offer_items") != 18000 {
		t.Fatal("default payout ignores settings")
	}
	public := httptest.NewRecorder()
	p.Catalog(public, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if strings.Contains(public.Body.String(), "internal@example.com") || !strings.Contains(public.Body.String(), "public@example.com") {
		t.Fatal("contact privacy boundary incorrect")
	}
}

func TestPanelClosedMonthBlocksNewRedemptions(t *testing.T) {
	p := commandPanel(t)
	id := mustCommand(t, p, offerCommand("closing-create-01", "Usluga do rozliczen", "A"))["id"].(string)
	code := issued(t, p, id, "closing-issue-001")
	itemID := scalar(t, p.DB, "SELECT id FROM voucher_items")
	mustCommand(t, p, panelCommand{Operation: "voucher.redeem", RequestID: "closing-redeem-01", Code: code, ItemID: fmt.Sprint(itemID)})
	zone, _ := time.LoadLocation("Europe/Warsaw")
	period := time.Now().In(zone).Format("2006-01")
	mustCommand(t, p, panelCommand{Operation: "settlement.close", RequestID: "closing-close-001", Period: period, PartnerID: "A"})
	code = issued(t, p, id, "closing-issue-002")
	itemID = scalar(t, p.DB, "SELECT MAX(id) FROM voucher_items")
	_, err := p.applyCommand(context.Background(), testAdmin, panelCommand{Operation: "voucher.redeem", RequestID: "closing-redeem-02", Code: code, ItemID: fmt.Sprint(itemID)})
	requireFailure(t, err, 409)
	if scalar(t, p.DB, "SELECT COUNT(*) FROM redemptions") != 1 {
		t.Fatal("closed period altered")
	}
}

func TestCalendarMonthsClampAtMonthEnd(t *testing.T) {
	for _, test := range []struct{ from, want string }{{"2027-01-31", "2027-02-28"}, {"2028-01-31", "2028-02-29"}} {
		date, _ := time.Parse("2006-01-02", test.from)
		if got := addMonths(date, 1).Format("2006-01-02"); got != test.want {
			t.Fatalf("%s: %s", test.from, got)
		}
	}
}

func TestPanelConcurrentRedemptionAndExpiredExtension(t *testing.T) {
	p := commandPanel(t)
	id := mustCommand(t, p, offerCommand("parallel-create-001", "Usluga do testu rownoleglosci", "A"))["id"].(string)
	code := issued(t, p, id, "parallel-issue-0001")
	itemID := scalar(t, p.DB, "SELECT id FROM voucher_items")
	if _, err := p.DB.Exec("UPDATE vouchers SET valid_until='2020-01-01'; UPDATE voucher_items SET state='expired'"); err != nil {
		t.Fatal(err)
	}
	mustCommand(t, p, panelCommand{Operation: "voucher.extend", RequestID: "parallel-extend-01", Code: code, Months: 3})
	if scalar(t, p.DB, "SELECT COUNT(*) FROM voucher_items WHERE state='available'") != 1 {
		t.Fatal("expired item was not restored")
	}
	var successes atomic.Int64
	var waiting sync.WaitGroup
	for i := 0; i < 12; i++ {
		waiting.Add(1)
		go func(i int) {
			defer waiting.Done()
			_, err := p.applyCommand(context.Background(), testAdmin, panelCommand{Operation: "voucher.redeem", RequestID: fmt.Sprintf("parallel-redeem-%03d", i), Code: code, ItemID: fmt.Sprint(itemID)})
			if err == nil {
				successes.Add(1)
			} else {
				var failure *commandError
				if !errors.As(err, &failure) || failure.Status != 409 {
					t.Errorf("unexpected parallel error: %v", err)
				}
			}
		}(i)
	}
	waiting.Wait()
	if successes.Load() != 1 || scalar(t, p.DB, "SELECT COUNT(*) FROM redemptions") != 1 {
		t.Fatal("parallel requests redeemed more than once")
	}
}
