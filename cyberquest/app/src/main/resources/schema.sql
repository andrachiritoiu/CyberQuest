CREATE TABLE IF NOT EXISTS scans (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    file              TEXT,
    network           TEXT,
    status            TEXT    NOT NULL,
    network_score     INTEGER,
    most_dangerous_ip TEXT,
    first_fix_code    TEXT,
    source            TEXT    NOT NULL,
    error             TEXT,
    raw_xml           TEXT,
    result_json       TEXT,
    created_at        TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS devices (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id     INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    ip          TEXT    NOT NULL,
    hostname    TEXT,
    vendor      TEXT,
    mac_masked  TEXT,
    device_type TEXT
);
CREATE INDEX IF NOT EXISTS idx_devices_scan ON devices (scan_id);

CREATE TABLE IF NOT EXISTS ports (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
    port      INTEGER NOT NULL,
    protocol  TEXT,
    state     TEXT,
    service   TEXT,
    product   TEXT,
    version   TEXT,
    title     TEXT
);
CREATE INDEX IF NOT EXISTS idx_ports_device ON ports (device_id);

CREATE TABLE IF NOT EXISTS findings (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id       INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    device_ip     TEXT    NOT NULL,
    code          TEXT    NOT NULL,
    port          INTEGER,
    protocol      TEXT,
    severity      TEXT    NOT NULL,
    points        INTEGER NOT NULL,
    evidence_id   TEXT,
    evidence_line INTEGER,
    evidence_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_findings_scan ON findings (scan_id);

CREATE TABLE IF NOT EXISTS notifications (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id     INTEGER NOT NULL,
    event_type  TEXT    NOT NULL,
    subject_key TEXT    NOT NULL,
    severity    TEXT,
    category    TEXT,
    read        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT    NOT NULL,
    UNIQUE (scan_id, event_type, subject_key)
);

CREATE TABLE IF NOT EXISTS audit_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id     INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    step        TEXT    NOT NULL,
    ts          TEXT    NOT NULL,
    detail_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_scan ON audit_events (scan_id);

-- C12: audit pentru analiza .eml (evenimente fara scanare, deci separat de audit_events, unde scan_id e NOT NULL).
-- Doar metadate: dimensiune, SHA-256, numar de indicii. Niciodata continutul e-mailului sau adrese.
CREATE TABLE IF NOT EXISTS eml_audit_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    step        TEXT    NOT NULL,
    ts          TEXT    NOT NULL,
    detail_json TEXT
);

CREATE TABLE IF NOT EXISTS preferences (
    key   TEXT PRIMARY KEY,
    value TEXT
);

-- Local session accounts (AuthService). Idempotent: existing local users survive.
CREATE TABLE IF NOT EXISTS auth_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    account_type TEXT NOT NULL DEFAULT 'family',
    created_at TEXT NOT NULL
);

-- Single-computer demo pairing only: no accounts or network-score relationship.
CREATE TABLE IF NOT EXISTS local_agent_pairing (
    id INTEGER PRIMARY KEY CHECK(id=1),
    phase TEXT NOT NULL,
    code_hash TEXT,
    expires_at INTEGER,
    claim_id TEXT,
    ticket_hash TEXT,
    agent_id TEXT,
    agent_name TEXT,
    credential_hash TEXT,
    credential_cipher TEXT,
    last_seen INTEGER
);
CREATE TABLE IF NOT EXISTS local_agent_rate (
    bucket TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    attempts INTEGER NOT NULL
);
-- One pending scan request at a time for the single paired local agent.
-- The agent reports its detected network and the resulting scan_id through
-- the existing heartbeat channel; the backend never contacts the agent.
CREATE TABLE IF NOT EXISTS local_agent_scan (
    id                INTEGER PRIMARY KEY CHECK(id=1),
    request_id        TEXT,
    target            TEXT,
    confirm           INTEGER NOT NULL DEFAULT 0,
    status            TEXT    NOT NULL DEFAULT 'IDLE',
    scan_id           INTEGER,
    error             TEXT,
    network_interface TEXT,
    network_ip        TEXT,
    network_subnet    TEXT,
    network_gateway   TEXT,
    network_ssid      TEXT,
    created_at        INTEGER,
    updated_at        INTEGER
);
