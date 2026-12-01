# Umi assistant de commande d'arômes

**En ligne : https://umi-y1al.onrender.com**
Hébergement gratuit : après 15 min sans visite, le site met environ une minute à se réveiller.

Umi aide une petite marque alimentaire à formuler sa demande d'arôme. Le client décrit son projet avec ses mots, Umi lui pose quelques questions, propose des arômes du catalogue, puis le client relit sa synthèse et l'envoie aux experts Givaudan.

Projet du Givaudan AI Challenge 2026 (HETIC), équipe Peanuts.

## Ce qui est simulé

| | En ligne (démo) | En production |
|---|---|---|
| Réponses d'Umi | Pré-calculées avec le vrai modèle, sur les parcours de démo ([ADR 0005](docs/ADR/0005-cache-ia.md)) | Générées en direct par l'API de l'équipe data |
| Connexion | Comptes de démo et de test en base, mot de passe haché, sans session | Le compte client, par l'annuaire Givaudan |
| Synthèse du brief | Phrases construites à partir des réponses et des questions d'Umi (`frontend/src/synthesis.ts`), sans IA | Rédigée par l'IA à partir de la conversation |
| Envoi de la demande | Enregistrée en base, sans back-office : les étapes de démo sont fixées | Transmise aux outils des experts, qui font avancer les étapes |
| Catalogue | 201 arômes de démonstration | Le catalogue Givaudan |
| Adresses de livraison et de facturation | Adresses fictives par compte (`frontend/src/user.ts`), à changer par mail avec le contact | Les adresses de la fiche client Givaudan |
| Délais (prise en charge, échantillons, facture) | Fourchettes calculées avec des délais moyens supposés (`frontend/src/schedule.ts`) | Le planning réel des équipes Givaudan |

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

3. Créer la base, une seule fois :
   ```
   docker exec aromes-db createdb -U postgres umi
   cd backend && uv run python scripts/init_db.py
   ```
   (`DATABASE_URL` dans `backend/.env` ; en ligne, la base est chez Neon — [ADR 0006](docs/ADR/0006-base-postgresql.md)).
   Pour remettre la démo à zéro : `uv run python scripts/init_db.py --reset`
4. `bash dev.sh` → http://localhost:5173

Comptes (mot de passe `umi2026`) : `leonie.durand@company.com` pour la démo, `ines.moreau@exemple.com` et `sam.bernard@exemple.com` pour les tests utilisateurs (chacun ses demandes), `utilisateur@exemple.com` sans aucune demande.

## Remplir le cache de l'IA

Les parcours de démo sont dans `ia/cache/scenarios.json` : le premier message du client, puis sa réponse à chaque question possible (sucrosité, chaleur, certifications). Le modèle choisit l'ordre de ses questions, le script répond à celle qui est posée. Avec l'API de l'équipe data lancée :

```
cd backend
DATA_API_FAKE=false uv run python scripts/build_cache.py
```

Le script affiche chaque échange et un ✅ par parcours arrivé aux arômes, puis écrit `ia/cache/responses.json`, à relire en PR avant de fusionner. Ensuite, `uv run python scripts/init_db.py` le charge en base (en ligne : sur Neon, puis Restart du service Render).
Les messages hors parcours sont gardés dans la table `missed_questions`.

## Architecture

```
Navigateur ──► FastAPI ──► AgentPort ──┬── DataApiAgent   (API data, en direct)
                │                      ├── CacheAgent     (réponses pré-calculées)
                │                      └── PydanticAIAgent (agent de secours)
                ├── BriefRepository ──► PostgreSQL (comptes, demandes, commandes)
                └── sert aussi le front construit (une seule adresse)
```

Le moteur se choisit avec `AGENT_ENGINE`, sans toucher au front ni à la route `/chat`.

- `frontend/` : React + Vite
- `backend/src/backend/` : `api/` (routes), `agent/` (port et adaptateurs), `briefs/` (demandes et leur stockage), `services/` (API data, cache)
- `ia/cache/` : parcours de démo et réponses pré-calculées
- `db/init/` : schéma de la base et données de démo
- `openapi.yaml` : le contrat de notre API — `ia/contrat-api.json` : celui de l'API data
- `docs/ADR/` : les décisions

## Déploiement

Render construit le `Dockerfile` à chaque push sur `main` ([ADR 0004](docs/ADR/0004-deploiement.md)). La configuration (`AGENT_ENGINE=cache`, `DATABASE_URL`) est dans la console Render, rien dans l'image.

## Règles

- Une branche par ticket, PR vers `develop` ; `main` ne reçoit que des livraisons, et c'est ce qui est en ligne
- Commits : `feat:` `fix:` `docs:` `chore:` `refactor:`
- Jamais de `.env` ni de clé dans le dépôt