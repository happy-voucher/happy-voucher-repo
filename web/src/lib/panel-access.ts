// Who may use the admin panel.
//
// With the backend API the server decides: GET /api/me returns the account's
// status and role from the `staff` table. New accounts ask for access and
// wait for an administrator. The Firebase demo data has no account list, so
// there only the project owner gets in.
import type { User } from "firebase/auth";
import { api } from "./api-client.ts";
import { initializeConnections } from "./connections.ts";
import { isAdministrator } from "./firebase/config.ts";

export type StaffRole = "admin" | "operator";
export type AccessStatus =
  "active" | "pending" | "rejected" | "none" | "unverified";

export interface PanelAccess {
  status: AccessStatus;
  role: StaffRole | null;
  mode: "api" | "firebase";
}

export async function resolvePanelAccess(user: User): Promise<PanelAccess> {
  const settings = await initializeConnections();
  if (settings.source !== "api")
    return isAdministrator(user)
      ? { status: "active", role: "admin", mode: "firebase" }
      : { status: "none", role: null, mode: "firebase" };
  const { data } = await api<{
    status: Exclude<AccessStatus, "unverified">;
    role: StaffRole | null;
  }>("GET", "/me");
  if (data.status === "none" && !user.emailVerified)
    return { status: "unverified", role: null, mode: "api" };
  return { status: data.status, role: data.role, mode: "api" };
}

export async function requestPanelAccess(): Promise<void> {
  await api("POST", "/me/access-request");
}

// ─── account management (administrators) ─────────────────────────────────
export interface StaffMember {
  uid: string;
  email: string;
  name: string;
  role: StaffRole;
  added_at: string;
  self: boolean;
  owner: boolean;
}
export interface AccessRequest {
  uid: string;
  email: string;
  name: string;
  requested_at: string;
  status: "pending" | "rejected";
}
export interface StaffInvite {
  email: string;
  role: StaffRole;
  invited_at: string;
}
export interface AccountsSnapshot {
  staff: StaffMember[];
  requests: AccessRequest[];
  invites: StaffInvite[];
}
export type AccountCommand =
  | { operation: "approve"; uid: string; role: StaffRole }
  | { operation: "reject"; uid: string }
  | { operation: "set_role"; uid: string; role: StaffRole }
  | { operation: "revoke"; uid: string }
  | { operation: "invite"; email: string; role: StaffRole }
  | { operation: "cancel_invite"; email: string };

export async function getAccounts(): Promise<AccountsSnapshot> {
  return (await api<AccountsSnapshot>("GET", "/admin/accounts")).data;
}
export async function updateAccount(
  command: AccountCommand,
): Promise<AccountsSnapshot> {
  return (await api<AccountsSnapshot>("POST", "/admin/accounts", command)).data;
}
