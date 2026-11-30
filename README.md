# Umi — assistant de commande d'arômes

**En ligne : https://umi-y1al.onrender.com**
Hébergement gratuit : après 15 min sans visite, le site met environ une minute à se réveiller.

Umi aide une petite marque alimentaire à formuler sa demande d'arôme. Le client décrit son projet avec ses mots, Umi lui pose quelques questions, propose des arômes du catalogue, puis le client relit sa synthèse et l'envoie aux experts Givaudan.

Projet du Givaudan AI Challenge 2026 (HETIC), équipe Peanuts.

## Ce qui est simulé

| | En ligne (démo) | En production |
|---|---|---|
| Réponses d'Umi | Pré-calculées avec le vrai modèle, sur les parcours de démo ([ADR 0005](docs/ADR/0005-cache-ia.md)) | Générées en direct par l'API de l'équipe data |
| Connexion | Un compte de démo (Léonie Durand), pré-rempli | Le compte du client |
| Envoi de la demande | Fichier JSON, effacé au redémarrage | Transmise aux outils des experts |
| Catalogue | 201 arômes de démonstration | Le catalogue Givaudan |

Une réponse en dehors des parcours de démo affiche un message, et les réponses prévues sont proposées.

## Lancer en local

1. Ouvrir le dépôt dans VS Code → **Reopen in Container** (tout s'installe, et `backend/.env` est créé)
2. Choisir le moteur dans `backend/.env` :

| `AGENT_ENGINE` | Ce qui répond | Il faut |
|---|---|---|
| `data_api` + `DATA_API_FAKE=true` | Des réponses d'exemple | Rien, pour développer |
| `data_api` | L'API de l'équipe data, en direct | Son API lancée sur le port 8001 |
| `cache` | Les réponses pré-calculées, comme en ligne | `ia/cache/responses.json` |
| `pydantic_ai` | Notre agent de secours | Ollama avec `qwen3.5:4b` |

3. `bash dev.sh` → http://localhost:5173

## Remplir le cache de l'IA

Les parcours de démo sont dans `ia/cache/scenarios.json`. Avec l'API de l'équipe data lancée :

```
cd backend
DATA_API_FAKE=false uv run python scripts/build_cache.py
```

Le script écrit `ia/cache/responses.json`, à relire en PR avant de fusionner.

## Architecture

```
Navigateur ──► FastAPI ──► AgentPort ──┬── DataApiAgent   (API data, en direct)
                │                      ├── CacheAgent     (réponses pré-calculées)
                │                      └── PydanticAIAgent (agent de secours)
                └── sert aussi le front construit (une seule adresse)
```

Le moteur se choisit avec `AGENT_ENGINE`, sans toucher au front ni à la route `/chat`.

- `frontend/` : React + Vite
- `backend/src/backend/` : `api/` (routes), `agent/` (port et adaptateurs), `services/` (API data, cache)
- `ia/cache/` : parcours de démo et réponses pré-calculées
- `openapi.yaml` : le contrat de notre API — `ia/contrat-api.json` : celui de l'API data
- `docs/ADR/` : les décisions

## Déploiement

Render construit le `Dockerfile` à chaque push sur `main` ([ADR 0004](docs/ADR/0004-deploiement.md)). La configuration (`AGENT_ENGINE=cache`) est dans la console Render, rien dans l'image.

## Règles

- Une branche par ticket, PR vers `develop` ; `main` ne reçoit que des livraisons, et c'est ce qui est en ligne
- Commits : `feat:` `fix:` `docs:` `chore:` `refactor:`
- Jamais de `.env` ni de clé dans le dépôt