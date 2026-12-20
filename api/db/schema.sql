-- Runtime schema matching schema.volt. Never drop or seed business records.
CREATE TABLE IF NOT EXISTS partners (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  api_url TEXT NOT NULL, api_key_hash BLOB NOT NULL UNIQUE, outbound_api_key TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS partner_services (
  id INTEGER PRIMARY KEY, partner_id INTEGER NOT NULL REFERENCES partners(id),
  external_id TEXT NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, UNIQUE(partner_id, external_id)
);
CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY, partner_id INTEGER NOT NULL REFERENCES partners(id),
  at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, ok INTEGER NOT NULL,
  error TEXT, handled_at DATETIME
);
CREATE TABLE IF NOT EXISTS offers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', price INTEGER NOT NULL,
  validity_days INTEGER NOT NULL, coordinator_partner_id INTEGER REFERENCES partners(id)
);
CREATE TABLE IF NOT EXISTS offer_items (
  id INTEGER PRIMARY KEY, offer_id INTEGER NOT NULL REFERENCES offers(id),
  service_id INTEGER NOT NULL REFERENCES partner_services(id),
  quantity INTEGER NOT NULL, partner_amount INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY, offer_id INTEGER NOT NULL REFERENCES offers(id),
  quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL, email TEXT NOT NULL,
  recipient_name TEXT, status TEXT NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, paid_at DATETIME
);
CREATE INDEX IF NOT EXISTS ix_orders_email ON orders(email);
CREATE TABLE IF NOT EXISTS vouchers (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE,
  order_id INTEGER NOT NULL REFERENCES orders(id), valid_until TEXT NOT NULL, cancelled_at DATETIME
);
CREATE TABLE IF NOT EXISTS voucher_items (
  id INTEGER PRIMARY KEY, voucher_id INTEGER NOT NULL REFERENCES vouchers(id),
  partner_id INTEGER NOT NULL REFERENCES partners(id), service_id INTEGER NOT NULL REFERENCES partner_services(id),
  partner_amount INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'available'
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES voucher_items(id),
  by_partner INTEGER NOT NULL, status TEXT NOT NULL, partner_booking_ref TEXT,
  starts_at DATETIME, idempotency_key TEXT UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_bookings_one_live ON bookings(item_id)
  WHERE status IN ('confirmed', 'uncertain');
CREATE TABLE IF NOT EXISTS redemptions (
  id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES voucher_items(id),
  partner_id INTEGER NOT NULL REFERENCES partners(id), partner_booking_ref TEXT,
  amount INTEGER NOT NULL, redeemed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  month TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE, reverted_at DATETIME, revert_reason TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_redemptions_one_active ON redemptions(item_id) WHERE reverted_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_redemptions_partner_month ON redemptions(partner_id, month);
CREATE TABLE IF NOT EXISTS voucher_events (
  id INTEGER PRIMARY KEY, voucher_id INTEGER NOT NULL REFERENCES vouchers(id),
  item_id INTEGER REFERENCES voucher_items(id), at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor TEXT NOT NULL, operation TEXT NOT NULL, from_state TEXT, to_state TEXT, note TEXT
);
CREATE INDEX IF NOT EXISTS ix_voucher_events_voucher_at ON voucher_events(voucher_id, at);
CREATE TABLE IF NOT EXISTS staff (uid TEXT PRIMARY KEY, role TEXT NOT NULL);

-- Additive tables for panel operations. Existing domain records are preserved.
CREATE TABLE IF NOT EXISTS panel_settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS manual_issues (
  order_id INTEGER PRIMARY KEY REFERENCES orders(id), buyer_name TEXT NOT NULL,
  reason TEXT NOT NULL, actor_uid TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS settlement_marks (
  period TEXT NOT NULL, partner_code TEXT NOT NULL, at TEXT NOT NULL, actor_uid TEXT NOT NULL,
  PRIMARY KEY(period, partner_code)
);
CREATE TABLE IF NOT EXISTS admin_commands (
  request_id TEXT PRIMARY KEY, actor_uid TEXT NOT NULL, payload_hash TEXT NOT NULL,
  result TEXT NOT NULL, at TEXT NOT NULL
);

-- Panel accounts: sign-up requests waiting for an administrator, e-mail
-- invitations and display details of staff members.
CREATE TABLE IF NOT EXISTS access_requests (
  uid TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
  requested_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'rejected'))
);
CREATE TABLE IF NOT EXISTS staff_invites (
  email TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('admin', 'operator')),
  invited_by TEXT NOT NULL, invited_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_profiles (
  uid TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
  added_at TEXT NOT NULL, added_by TEXT NOT NULL
);
