CREATE TABLE IF NOT EXISTS groups (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  created_at VARCHAR(30) NOT NULL,
  archived_at VARCHAR(30)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS participants (
  id CHAR(36) PRIMARY KEY,
  group_id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  role ENUM('admin','member') NOT NULL DEFAULT 'member',
  created_at VARCHAR(30) NOT NULL,
  INDEX participants_by_group (group_id, created_at),
  FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS device_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  created_at VARCHAR(30) NOT NULL,
  expires_at VARCHAR(30) NOT NULL,
  INDEX device_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS device_participants (
  device_token_hash CHAR(64) NOT NULL,
  participant_id CHAR(36) NOT NULL,
  PRIMARY KEY (device_token_hash, participant_id),
  FOREIGN KEY (device_token_hash) REFERENCES device_sessions(token_hash) ON DELETE CASCADE,
  FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS invites (
  code_hash CHAR(64) PRIMARY KEY,
  group_id CHAR(36) NOT NULL,
  created_by CHAR(36) NOT NULL,
  expires_at VARCHAR(30) NOT NULL,
  revoked_at VARCHAR(30),
  created_at VARCHAR(30) NOT NULL,
  INDEX invites_by_group (group_id, expires_at),
  FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES participants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS expenses (
  id CHAR(36) PRIMARY KEY,
  group_id CHAR(36) NOT NULL,
  payer_id CHAR(36) NOT NULL,
  created_by CHAR(36) NOT NULL,
  description VARCHAR(120) NOT NULL,
  category VARCHAR(32) NOT NULL,
  amount_cents BIGINT NOT NULL,
  expense_date VARCHAR(10) NOT NULL,
  created_at VARCHAR(30) NOT NULL,
  updated_at VARCHAR(30) NOT NULL,
  INDEX expenses_by_group (group_id, expense_date, created_at),
  FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
  FOREIGN KEY (payer_id) REFERENCES participants(id),
  FOREIGN KEY (created_by) REFERENCES participants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS expense_shares (
  expense_id CHAR(36) NOT NULL,
  participant_id CHAR(36) NOT NULL,
  share_cents BIGINT NOT NULL,
  PRIMARY KEY (expense_id, participant_id),
  INDEX shares_by_participant (participant_id),
  FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
  FOREIGN KEY (participant_id) REFERENCES participants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS pix_details (
  participant_id CHAR(36) PRIMARY KEY,
  holder_name VARCHAR(100) NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  key_type ENUM('CPF','CNPJ','Celular','E-mail','Aleatória') NOT NULL,
  encrypted_key TEXT NOT NULL,
  updated_at VARCHAR(30) NOT NULL,
  FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
