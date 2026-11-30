CREATE TABLE IF NOT EXISTS users (
    email         text PRIMARY KEY,
    first_name    text NOT NULL,
    last_name     text NOT NULL,
    company       text NOT NULL,
    password_hash text NOT NULL
);

CREATE TABLE IF NOT EXISTS briefs (
    id           text PRIMARY KEY,
    client_email text REFERENCES users (email),
    created_at   timestamptz NOT NULL,
    step         integer NOT NULL CHECK (step BETWEEN 1 AND 5),
    data         jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS briefs_by_client ON briefs (client_email, created_at DESC);