PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 80),
    created_at TEXT NOT NULL,
    archived_at TEXT
  );
  CREATE TABLE IF NOT EXISTS participants (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 60),
    role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin','member')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS participants_by_group ON participants(group_id, created_at);
  CREATE TABLE IF NOT EXISTS device_sessions (
    token_hash TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS device_sessions_expires ON device_sessions(expires_at);
  CREATE TABLE IF NOT EXISTS device_participants (
    device_token_hash TEXT NOT NULL REFERENCES device_sessions(token_hash) ON DELETE CASCADE,
    participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    PRIMARY KEY(device_token_hash, participant_id)
  );
  CREATE TABLE IF NOT EXISTS invites (
    code_hash TEXT PRIMARY KEY,
    group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    created_by TEXT NOT NULL REFERENCES participants(id),
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS invites_by_group ON invites(group_id, expires_at);
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    payer_id TEXT NOT NULL REFERENCES participants(id),
    created_by TEXT NOT NULL REFERENCES participants(id),
    description TEXT NOT NULL CHECK(length(description) BETWEEN 1 AND 120),
    category TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK(amount_cents > 0 AND amount_cents <= 100000000000),
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS expenses_by_group ON expenses(group_id, expense_date DESC, created_at DESC);
  CREATE TABLE IF NOT EXISTS expense_shares (
    expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    participant_id TEXT NOT NULL REFERENCES participants(id),
    share_cents INTEGER NOT NULL CHECK(share_cents >= 0),
    PRIMARY KEY(expense_id, participant_id)
  );
  CREATE INDEX IF NOT EXISTS shares_by_participant ON expense_shares(participant_id);
  CREATE TABLE IF NOT EXISTS pix_details (
    participant_id TEXT PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
    holder_name TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    key_type TEXT NOT NULL CHECK(key_type IN ('CPF','CNPJ','Celular','E-mail','Aleatória')),
    encrypted_key TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
