package db

import (
	"context"
	"database/sql"
	_ "embed"
)

//go:embed schema.sql
var runtimeSchema string

// Initialize creates missing tables without replacing existing records.
func Initialize(ctx context.Context, database *sql.DB) error {
	tx, err := database.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, runtimeSchema); err != nil {
		return err
	}
	return tx.Commit()
}
