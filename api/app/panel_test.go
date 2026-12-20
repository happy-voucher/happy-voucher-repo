package app

import (
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/happy-voucher/happy-voucher-repo/db"
	_ "github.com/mattn/go-sqlite3"
)

func panelDatabase(t *testing.T) *sql.DB {
	t.Helper()
	database, err := sql.Open("sqlite3", filepath.Join(t.TempDir(), "panel.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = database.Close() })
	if err := db.Initialize(context.Background(), database); err != nil {
		t.Fatal(err)
	}
	return database
}

func TestPanelReadsSQLiteAndKeepsSecretsPrivate(t *testing.T) {
	database := panelDatabase(t)
	_, err := database.Exec(`
INSERT INTO partners VALUES (1, 'A', 'Partner A', 'http://partner.test', X'AB', 'private-partner-key');
INSERT INTO partner_services VALUES (1, 1, 'massage', 'Masaz', 15000, 1);
INSERT INTO offers VALUES (1, 'Oferta', 'Opis', 'service', 'active', 20000, 90, NULL);
INSERT INTO offer_items VALUES (1, 1, 1, 1, 15000);
INSERT INTO orders VALUES (1, 1, 1, 20000, 'customer@example.com', NULL, 'paid', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
INSERT INTO vouchers VALUES (1, 'VD-REAL', 1, '2027-07-01', NULL);
INSERT INTO voucher_items VALUES (1, 1, 1, 1, 15000, 'available');
`)
	if err != nil {
		t.Fatal(err)
	}
	panel := Panel{DB: database}
	response := httptest.NewRecorder()
	panel.Bootstrap(response, httptest.NewRequest(http.MethodGet, "/api/admin/bootstrap", nil))
	if response.Code != 200 {
		t.Fatalf("bootstrap: %d %s", response.Code, response.Body.String())
	}
	var payload struct {
		Data struct {
			Catalog []struct {
				Price float64 `json:"price"`
			} `json:"catalog"`
			Vouchers []struct {
				Code       string `json:"code"`
				ValidUntil string `json:"validUntil"`
			} `json:"vouchers"`
		} `json:"data"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
	if len(payload.Data.Catalog) != 1 || payload.Data.Catalog[0].Price != 200 {
		t.Fatalf("prices not converted from grosze: %s", response.Body.String())
	}
	if len(payload.Data.Vouchers) != 1 || payload.Data.Vouchers[0].Code != "VD-REAL" || payload.Data.Vouchers[0].ValidUntil != "2027-07-01T23:59:59+02:00" {
		t.Fatalf("voucher or Warsaw summer expiry incorrect: %s", response.Body.String())
	}
	if strings.Contains(response.Body.String(), "private-partner-key") || strings.Contains(response.Body.String(), "api_key_hash") {
		t.Fatal("partner secret exposed")
	}
	public := httptest.NewRecorder()
	panel.Catalog(public, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if public.Code != 200 || strings.Contains(public.Body.String(), "customer@example.com") || strings.Contains(public.Body.String(), "VD-REAL") {
		t.Fatalf("public catalog contains private data or failed: %s", public.Body.String())
	}
	if _, err := database.Exec("UPDATE offers SET status = 'withdrawn'"); err != nil {
		t.Fatal(err)
	}
	public = httptest.NewRecorder()
	panel.Catalog(public, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if strings.Contains(public.Body.String(), `"id":"1"`) {
		t.Fatal("withdrawn offer exposed in public catalog")
	}
}

func TestPanelRejectsUnauthenticatedRead(t *testing.T) {
	panel := Panel{DB: panelDatabase(t)}
	response := httptest.NewRecorder()
	called := false
	panel.Staff(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { called = true })).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/admin/bootstrap", nil))
	if called || (response.Code != 401 && response.Code != 503) {
		t.Fatalf("unauthenticated request reached panel: %d", response.Code)
	}
}
