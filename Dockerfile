# --- Étape 1 : Construction du front ---
FROM node:24-trixie-slim AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- Étape 2 : Construction du backend ---
FROM python:3.12-slim-trixie
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /usr/local/bin/uv

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1 \
    STATIC_DIR=/app/static \
    BRIEFS_DIR=/tmp/briefs \
    CACHE_FILE=/app/ia/cache/responses.json

WORKDIR /app/backend
# Les dépendances 
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/README.md ./
COPY backend/src ./src
RUN uv sync --frozen --no-dev

COPY --from=front /front/dist /app/static
# Les réponses pré-calculées de l'IA 
COPY ia/cache /app/ia/cache

# Pas de root : l'appli tourne avec un utilisateur sans privilèges
RUN useradd --create-home app
USER app

# L'hébergeur choisit le port (variable PORT)
EXPOSE 8000
CMD ["sh", "-c", "/app/backend/.venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]