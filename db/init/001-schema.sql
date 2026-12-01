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


-- Les réponses de l'IA pré-calculées (ADR 0005), chargées depuis ia/cache/responses.json
CREATE TABLE IF NOT EXISTS cached_answers (
    key            text PRIMARY KEY,
    model          text NOT NULL,
    prompt_version text NOT NULL,
    generated_at   text NOT NULL,
    conversation   jsonb NOT NULL,
    response       jsonb NOT NULL
);

-- Les messages hors parcours de démo : ce que les testeurs ont vraiment demandé
CREATE TABLE IF NOT EXISTS missed_questions (
    id           serial PRIMARY KEY,
    asked_at     timestamptz NOT NULL DEFAULT now(),
    conversation jsonb NOT NULL
);