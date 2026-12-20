package app

import (
	"context"
	"testing"

	"firebase.google.com/go/v4/auth"
)

func accountsPanel(t *testing.T) Panel {
	t.Helper()
	p := commandPanel(t)
	if _, err := p.DB.Exec("INSERT INTO staff(uid, role) VALUES ('owner-uid', 'admin')"); err != nil {
		t.Fatal(err)
	}
	return p
}

func mustAccount(t *testing.T, p Panel, c accountCommand) {
	t.Helper()
	if err := p.applyAccount(context.Background(), testAdmin, c); err != nil {
		t.Fatalf("%s: %v", c.Operation, err)
	}
}

func requestAccess(t *testing.T, p Panel, uid, email string) {
	t.Helper()
	if _, err := p.DB.Exec("INSERT INTO access_requests(uid, email, name, requested_at) VALUES (?, ?, '', ?)", uid, email, now()); err != nil {
		t.Fatal(err)
	}
}

func TestAccessRequestNeedsAnAdministratorToApprove(t *testing.T) {
	p := accountsPanel(t)
	requestAccess(t, p, "ania-uid", "ania@example.com")
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'ania-uid'") != 0 {
		t.Fatal("a request alone must not grant access")
	}
	mustAccount(t, p, accountCommand{Operation: "approve", UID: "ania-uid", Role: "operator"})
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'ania-uid' AND role = 'operator'") != 1 {
		t.Fatal("approved account should become an operator")
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM access_requests") != 0 {
		t.Fatal("approved request should leave the waiting list")
	}
}

func TestRejectedRequestStaysWithoutAccess(t *testing.T) {
	p := accountsPanel(t)
	requestAccess(t, p, "obcy-uid", "obcy@example.com")
	mustAccount(t, p, accountCommand{Operation: "reject", UID: "obcy-uid"})
	if scalar(t, p.DB, "SELECT COUNT(*) FROM access_requests WHERE status = 'rejected'") != 1 {
		t.Fatal("request should be marked as rejected")
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'obcy-uid'") != 0 {
		t.Fatal("rejected account must not get a role")
	}
}

func TestInvitedEmailGetsItsRoleOnFirstVerifiedSignIn(t *testing.T) {
	p := accountsPanel(t)
	mustAccount(t, p, accountCommand{Operation: "invite", Email: "kasia@example.com", Role: "admin"})
	user := &auth.Token{UID: "kasia-uid", Claims: map[string]any{"email": "Kasia@Example.com", "email_verified": true}}
	tx, err := p.DB.Begin()
	if err != nil {
		t.Fatal(err)
	}
	if err := acceptInvite(context.Background(), tx, user); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'kasia-uid' AND role = 'admin'") != 1 {
		t.Fatal("invited account should receive the invited role")
	}
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff_invites") != 0 {
		t.Fatal("used invitation should be removed")
	}
}

func TestUnverifiedEmailCannotUseAnInvitation(t *testing.T) {
	p := accountsPanel(t)
	mustAccount(t, p, accountCommand{Operation: "invite", Email: "kasia@example.com", Role: "operator"})
	user := &auth.Token{UID: "fake-uid", Claims: map[string]any{"email": "kasia@example.com", "email_verified": false}}
	tx, _ := p.DB.Begin()
	if err := acceptInvite(context.Background(), tx, user); err != nil {
		t.Fatal(err)
	}
	_ = tx.Commit()
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'fake-uid'") != 0 {
		t.Fatal("an unverified e-mail must not claim an invitation")
	}
}

func TestAdministratorsCannotLockThemselvesOut(t *testing.T) {
	p := accountsPanel(t)
	err := p.applyAccount(context.Background(), testAdmin, accountCommand{Operation: "revoke", UID: testAdmin.UID})
	requireFailure(t, err, 409)
	err = p.applyAccount(context.Background(), testAdmin, accountCommand{Operation: "set_role", UID: testAdmin.UID, Role: "operator"})
	requireFailure(t, err, 409)

	requestAccess(t, p, "second-uid", "second@example.com")
	mustAccount(t, p, accountCommand{Operation: "approve", UID: "second-uid", Role: "admin"})
	mustAccount(t, p, accountCommand{Operation: "set_role", UID: "second-uid", Role: "operator"})
	mustAccount(t, p, accountCommand{Operation: "revoke", UID: "second-uid"})
	if scalar(t, p.DB, "SELECT COUNT(*) FROM staff WHERE uid = 'second-uid'") != 0 {
		t.Fatal("revoked account should lose access")
	}
}

func TestOwnerAccountIsProtected(t *testing.T) {
	p := accountsPanel(t)
	previous := BootstrapAdminEmail
	BootstrapAdminEmail = "owner@example.com"
	t.Cleanup(func() { BootstrapAdminEmail = previous })
	if _, err := p.DB.Exec("INSERT INTO staff(uid, role) VALUES ('real-owner', 'admin')"); err != nil {
		t.Fatal(err)
	}
	if _, err := p.DB.Exec("INSERT INTO staff_profiles(uid, email, added_at, added_by) VALUES ('real-owner', 'owner@example.com', ?, 'system')", now()); err != nil {
		t.Fatal(err)
	}
	err := p.applyAccount(context.Background(), testAdmin, accountCommand{Operation: "revoke", UID: "real-owner"})
	requireFailure(t, err, 409)
}

func TestAccountCommandsValidateInput(t *testing.T) {
	p := accountsPanel(t)
	for _, c := range []accountCommand{
		{Operation: "approve", UID: "x", Role: "superuser"},
		{Operation: "invite", Email: "not-an-email", Role: "operator"},
		{Operation: "approve", Role: "operator"},
		{Operation: "delete-everything"},
	} {
		requireFailure(t, p.applyAccount(context.Background(), testAdmin, c), 400)
	}
	requireFailure(t, p.applyAccount(context.Background(), testAdmin, accountCommand{Operation: "approve", UID: "nobody", Role: "operator"}), 404)
}
