package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"
	_ "time/tzdata"

	firebase "firebase.google.com/go/v4"
	"github.com/Piechutowski/volt/nao/run"
	"github.com/happy-voucher/happy-voucher-repo/app"
	"github.com/happy-voucher/happy-voucher-repo/db"
	_ "github.com/mattn/go-sqlite3"
	"google.golang.org/api/option"
)

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func main() {
	if err := serve(); err != nil {
		slog.Error("backend stopped", "error", err)
		os.Exit(1)
	}
}

func serve() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	path := env("DATABASE_PATH", "data/happy-voucher.db")
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	database, err := run.Open("sqlite3", path, slog.Default())
	if err != nil {
		return err
	}
	defer database.Close()
	if err := db.Initialize(ctx, database.Pool()); err != nil {
		return err
	}
	project := env("FIREBASE_PROJECT_ID", "happy-voucher-7c4f2")
	// Token verification only needs Google's public signing certificates.
	// Privileged Firebase administration is deliberately not used here.
	firebaseApp, err := firebase.NewApp(ctx, &firebase.Config{ProjectID: project}, option.WithoutAuthentication())
	if err != nil {
		return err
	}
	app.FirebaseAuth, err = firebaseApp.Auth(ctx)
	if err != nil {
		return err
	}
	app.StaffDB = database.Pool()
	app.BootstrapAdminEmail = env("BOOTSTRAP_ADMIN_EMAIL", "krystek7313@gmail.com")
	panel := app.Panel{DB: database.Pool()}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if err := database.Pool().PingContext(r.Context()); err != nil {
			w.WriteHeader(503)
			_, _ = w.Write([]byte(`{"status":"unavailable"}`))
			return
		}
		_, _ = w.Write([]byte(`{"status":"ok","business_operations":"partial","panel_writes":"available","partner_integrations":"not_implemented"}`))
	})
	mux.Handle("GET /api/admin/bootstrap", panel.Staff(http.HandlerFunc(panel.Bootstrap)))
	mux.Handle("POST /api/admin/actions", panel.Staff(http.HandlerFunc(panel.Mutate)))
	mux.HandleFunc("GET /api/catalog", panel.Catalog)
	// accounts: any signed-in user can check status and ask for access;
	// only administrators manage who gets in
	mux.HandleFunc("GET /api/me", panel.Me)
	mux.HandleFunc("POST /api/me/access-request", panel.RequestAccess)
	mux.Handle("GET /api/admin/accounts", panel.Staff(panel.AdminOnly(http.HandlerFunc(panel.Accounts))))
	mux.Handle("POST /api/admin/accounts", panel.Staff(panel.AdminOnly(http.HandlerFunc(panel.UpdateAccount))))
	mux.Handle("/", app.NewRouter(app.Controllers{
		DB: database, Admin: app.Admin{}, Shop: app.Shop{}, Partner: app.Partner{},
	}))
	server := &http.Server{
		Addr: env("LISTEN_ADDR", "127.0.0.1:8080"), Handler: app.Cors(mux),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second,
		WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second,
	}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = server.Shutdown(shutdown)
	}()
	slog.Info("Happy-Voucher API", "address", server.Addr, "database", path, "firebase_project", project)
	slog.Info("Panel reads and writes are available; original partner/shop controllers remain incomplete")
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
