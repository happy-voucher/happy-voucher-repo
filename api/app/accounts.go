package app

// Panel accounts. Anyone can sign in with Firebase, but only accounts with a
// row in `staff` can use the panel. New users ask for access and wait for an
// administrator; an administrator can also invite an e-mail address up front,
// and that account gets its role on the first verified sign-in.
import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"firebase.google.com/go/v4/auth"
)

var validRoles = map[string]bool{"admin": true, "operator": true}

type accountCommand struct {
	Operation string `json:"operation"`
	UID       string `json:"uid"`
	Email     string `json:"email"`
	Role      string `json:"role"`
}

func now() string { return time.Now().UTC().Format(time.RFC3339) }

func claim(user *auth.Token, key string) string {
	value, _ := user.Claims[key].(string)
	return strings.TrimSpace(value)
}

func emailVerified(user *auth.Token) bool {
	verified, _ := user.Claims["email_verified"].(bool)
	return verified && claim(user, "email") != ""
}

// signedInUser checks the Firebase ID token without requiring a panel role.
func (p Panel) signedInUser(w http.ResponseWriter, r *http.Request) *auth.Token {
	if FirebaseAuth == nil {
		panelError(w, 503, "AUTH_UNAVAILABLE", "Logowanie na serwerze nie jest skonfigurowane.")
		return nil
	}
	const prefix = "Bearer "
	header := r.Header.Get("Authorization")
	if len(header) <= len(prefix) || header[:len(prefix)] != prefix {
		panelError(w, 401, "UNAUTHENTICATED", "Zaloguj się do panelu.")
		return nil
	}
	user, err := FirebaseAuth.VerifyIDToken(r.Context(), header[len(prefix):])
	if err != nil {
		panelError(w, 401, "UNAUTHENTICATED", "Sesja wygasła lub token jest nieprawidłowy.")
		return nil
	}
	return user
}

// acceptInvite gives a verified user the role an administrator reserved for
// their e-mail address.
func acceptInvite(ctx context.Context, tx *sql.Tx, user *auth.Token) error {
	if !emailVerified(user) {
		return nil
	}
	email := strings.ToLower(claim(user, "email"))
	var role, invitedBy string
	err := tx.QueryRowContext(ctx, "SELECT role, invited_by FROM staff_invites WHERE email = ?", email).Scan(&role, &invitedBy)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "INSERT INTO staff(uid, role) VALUES (?, ?) ON CONFLICT(uid) DO NOTHING", user.UID, role); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "INSERT INTO staff_profiles(uid, email, name, added_at, added_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO NOTHING", user.UID, email, claim(user, "name"), now(), invitedBy); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM staff_invites WHERE email = ?", email); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, "DELETE FROM access_requests WHERE uid = ?", user.UID)
	return err
}

// Me reports what the signed-in account may do: active (with a role),
// pending, rejected or none.
func (p Panel) Me(w http.ResponseWriter, r *http.Request) {
	user := p.signedInUser(w, r)
	if user == nil {
		return
	}
	if err := EnsureOwnerStaff(r.Context(), user); err != nil {
		slog.Error("staff bootstrap", "error", err)
		panelError(w, 500, "INTERNAL", "Nie udało się sprawdzić uprawnień.")
		return
	}
	tx, err := p.DB.BeginTx(r.Context(), nil)
	if err != nil {
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się odczytać konta.")
		return
	}
	defer tx.Rollback()
	if err := acceptInvite(r.Context(), tx, user); err != nil {
		slog.Error("accept invite", "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się odczytać konta.")
		return
	}
	email := strings.ToLower(claim(user, "email"))
	account := record{"uid": user.UID, "email": email, "name": claim(user, "name"), "status": "none", "role": nil}
	var role string
	err = tx.QueryRowContext(r.Context(), "SELECT role FROM staff WHERE uid = ?", user.UID).Scan(&role)
	switch {
	case err == nil && validRoles[role]:
		account["status"], account["role"] = "active", role
		// keep the e-mail shown in the account list current
		if _, err := tx.ExecContext(r.Context(), "INSERT INTO staff_profiles(uid, email, name, added_at, added_by) VALUES (?, ?, ?, ?, 'system') ON CONFLICT(uid) DO UPDATE SET email = excluded.email, name = excluded.name", user.UID, email, claim(user, "name"), now()); err != nil {
			slog.Error("staff profile", "error", err)
		}
	case err == nil || errors.Is(err, sql.ErrNoRows):
		var status string
		if err := tx.QueryRowContext(r.Context(), "SELECT status FROM access_requests WHERE uid = ?", user.UID).Scan(&status); err == nil {
			account["status"] = status
		}
	default:
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się odczytać konta.")
		return
	}
	if err := tx.Commit(); err != nil {
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się odczytać konta.")
		return
	}
	writeJSON(w, 200, record{"data": account})
}

// RequestAccess puts a verified account on the administrator's waiting list.
func (p Panel) RequestAccess(w http.ResponseWriter, r *http.Request) {
	user := p.signedInUser(w, r)
	if user == nil {
		return
	}
	if !emailVerified(user) {
		panelError(w, 403, "EMAIL_NOT_VERIFIED", "Najpierw potwierdź adres e-mail (link w wiadomości od Firebase).")
		return
	}
	var role string
	if err := p.DB.QueryRowContext(r.Context(), "SELECT role FROM staff WHERE uid = ?", user.UID).Scan(&role); err == nil {
		panelError(w, 409, "ALREADY_ACTIVE", "To konto ma już dostęp do panelu.")
		return
	}
	_, err := p.DB.ExecContext(r.Context(),
		"INSERT INTO access_requests(uid, email, name, requested_at, status) VALUES (?, ?, ?, ?, 'pending') ON CONFLICT(uid) DO UPDATE SET email = excluded.email, name = excluded.name, requested_at = excluded.requested_at, status = 'pending'",
		user.UID, strings.ToLower(claim(user, "email")), claim(user, "name"), now())
	if err != nil {
		slog.Error("access request", "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się wysłać prośby o dostęp.")
		return
	}
	writeJSON(w, 200, record{"data": record{"status": "pending"}})
}

// AdminOnly lets through staff with the administrator role.
func (p Panel) AdminOnly(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		actor, _ := r.Context().Value(staffContextKey{}).(staffIdentity)
		if actor.Role != "admin" {
			panelError(w, 403, "FORBIDDEN", "Zarządzanie kontami wymaga roli administratora.")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (p Panel) accountsSnapshot(ctx context.Context, self string) (record, error) {
	tx, err := p.DB.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	staff, err := readRows(ctx, tx, `SELECT s.uid, s.role, COALESCE(pr.email, '') AS email, COALESCE(pr.name, '') AS name,
		COALESCE(pr.added_at, '') AS added_at FROM staff s LEFT JOIN staff_profiles pr ON pr.uid = s.uid
		ORDER BY CASE s.role WHEN 'admin' THEN 0 ELSE 1 END, email`)
	if err != nil {
		return nil, err
	}
	for _, row := range staff {
		row["self"] = textField(row, "uid") == self
		row["owner"] = BootstrapAdminEmail != "" && strings.EqualFold(textField(row, "email"), BootstrapAdminEmail)
	}
	requests, err := readRows(ctx, tx, "SELECT uid, email, name, requested_at, status FROM access_requests ORDER BY status, requested_at")
	if err != nil {
		return nil, err
	}
	invites, err := readRows(ctx, tx, "SELECT email, role, invited_at FROM staff_invites ORDER BY invited_at")
	if err != nil {
		return nil, err
	}
	return record{"staff": staff, "requests": requests, "invites": invites}, nil
}

// Accounts lists staff, waiting requests and open invitations.
func (p Panel) Accounts(w http.ResponseWriter, r *http.Request) {
	actor, _ := r.Context().Value(staffContextKey{}).(staffIdentity)
	snapshot, err := p.accountsSnapshot(r.Context(), actor.UID)
	if err != nil {
		slog.Error("accounts", "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się odczytać kont.")
		return
	}
	writeJSON(w, 200, record{"data": snapshot})
}

// UpdateAccount approves, rejects, changes, revokes or invites an account.
func (p Panel) UpdateAccount(w http.ResponseWriter, r *http.Request) {
	actor, _ := r.Context().Value(staffContextKey{}).(staffIdentity)
	var c accountCommand
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&c); err != nil {
		panelError(w, 400, "VALIDATION_FAILED", "Nieprawidłowe dane formularza.")
		return
	}
	c.Email = strings.ToLower(strings.TrimSpace(c.Email))
	if err := p.applyAccount(r.Context(), actor, c); err != nil {
		var failure *commandError
		if errors.As(err, &failure) {
			panelError(w, failure.Status, failure.Code, failure.Message)
			return
		}
		slog.Error("account command", "operation", c.Operation, "error", err)
		panelError(w, 500, "DATABASE_ERROR", "Nie udało się zapisać zmiany konta.")
		return
	}
	snapshot, err := p.accountsSnapshot(r.Context(), actor.UID)
	if err != nil {
		panelError(w, 500, "DATABASE_ERROR", "Zmiana zapisana, ale nie udało się odświeżyć listy kont.")
		return
	}
	writeJSON(w, 200, record{"data": snapshot})
}

func (p Panel) applyAccount(ctx context.Context, actor staffIdentity, c accountCommand) error {
	needsRole := c.Operation == "approve" || c.Operation == "set_role" || c.Operation == "invite"
	if needsRole && !validRoles[c.Role] {
		return invalid("Wybierz rolę: administrator albo operator.")
	}
	needsUID := c.Operation == "approve" || c.Operation == "reject" || c.Operation == "set_role" || c.Operation == "revoke"
	if needsUID && (c.UID == "" || len(c.UID) > 128) {
		return invalid("Nie wskazano konta.")
	}
	if (c.Operation == "set_role" || c.Operation == "revoke") && c.UID == actor.UID {
		return conflict("Nie możesz zmienić ani odebrać dostępu własnemu kontu.")
	}
	tx, err := p.DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	switch c.Operation {
	case "approve":
		var email, name string
		err := tx.QueryRowContext(ctx, "SELECT email, name FROM access_requests WHERE uid = ?", c.UID).Scan(&email, &name)
		if errors.Is(err, sql.ErrNoRows) {
			return missing()
		}
		if err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO staff(uid, role) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET role = excluded.role", c.UID, c.Role); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO staff_profiles(uid, email, name, added_at, added_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET email = excluded.email, name = excluded.name", c.UID, email, name, now(), actor.UID); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, "DELETE FROM access_requests WHERE uid = ?", c.UID); err != nil {
			return err
		}
	case "reject":
		result, err := tx.ExecContext(ctx, "UPDATE access_requests SET status = 'rejected' WHERE uid = ?", c.UID)
		if err != nil {
			return err
		}
		if changed, _ := result.RowsAffected(); changed == 0 {
			return missing()
		}
	case "set_role", "revoke":
		var role, email string
		err := tx.QueryRowContext(ctx, "SELECT s.role, COALESCE(pr.email, '') FROM staff s LEFT JOIN staff_profiles pr ON pr.uid = s.uid WHERE s.uid = ?", c.UID).Scan(&role, &email)
		if errors.Is(err, sql.ErrNoRows) {
			return missing()
		}
		if err != nil {
			return err
		}
		if BootstrapAdminEmail != "" && strings.EqualFold(email, BootstrapAdminEmail) {
			return conflict("Konto głównego administratora nie może być zmienione.")
		}
		if role == "admin" && (c.Operation == "revoke" || c.Role != "admin") {
			var admins int
			if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM staff WHERE role = 'admin'").Scan(&admins); err != nil {
				return err
			}
			if admins <= 1 {
				return conflict("Panel musi mieć co najmniej jednego administratora.")
			}
		}
		if c.Operation == "set_role" {
			_, err = tx.ExecContext(ctx, "UPDATE staff SET role = ? WHERE uid = ?", c.Role, c.UID)
		} else {
			if _, err = tx.ExecContext(ctx, "DELETE FROM staff_profiles WHERE uid = ?", c.UID); err == nil {
				_, err = tx.ExecContext(ctx, "DELETE FROM staff WHERE uid = ?", c.UID)
			}
		}
		if err != nil {
			return err
		}
	case "invite":
		if !validEmail(c.Email) {
			return invalid("Podaj poprawny adres e-mail.")
		}
		var exists int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM staff_profiles WHERE email = ?", c.Email).Scan(&exists); err != nil {
			return err
		}
		if exists > 0 {
			return conflict("To konto ma już dostęp do panelu.")
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO staff_invites(email, role, invited_by, invited_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET role = excluded.role, invited_by = excluded.invited_by, invited_at = excluded.invited_at", c.Email, c.Role, actor.UID, now()); err != nil {
			return err
		}
	case "cancel_invite":
		if _, err := tx.ExecContext(ctx, "DELETE FROM staff_invites WHERE email = ?", c.Email); err != nil {
			return err
		}
	default:
		return invalid("Nieznana operacja na koncie.")
	}
	return tx.Commit()
}
