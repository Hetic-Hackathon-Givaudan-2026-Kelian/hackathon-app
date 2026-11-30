# ADR 0004 — Déploiement sur Render, en une seule image

- **Statut** : acceptée — pour la base, remplacée par l'[ADR 0006](0006-base-postgresql.md)
- **Date** : 30/11/2026
- **Décideur** : Kelian Halleray (tech lead)

## Contexte

Le jury veut un lien public qui marche sans nous, du 3 au 31 décembre.
Contraintes : 0 €, un front React et une API FastAPI à héberger, aucun secret dans l'image, 4 jours et un développeur dans l'équipe.
L'IA (Qwen, Ollama, ChromaDB) ne tient pas dans une offre gratuite : en production, elle est remplacée par un cache (ADR 0005).

## Critères

**Éliminatoires** : 0 € sans carte bancaire, Dockerfile accepté, rien n'expire avant le 31 décembre.

**Pondérés** :

| Critère | Poids |
|---|---|
| Effort jusqu'au premier déploiement | 3 |
| Pas de crédit ni d'expiration à surveiller | 3 |
| Déploiement auto depuis main, retour arrière | 2 |
| Attente du jury (mise en veille) | 2 |
| Données dans l'UE | 1 |
| Réversibilité | 1 |

## Options

Offres relevées le 30/11/2026. Éliminés : Koyeb, Fly.io et Cloud Run (carte exigée), Railway (crédit qui peut s'épuiser).

| Critère | Poids | A. Render, une image | B. Vercel + Render | C. Azure for Students |
|---|---|---|---|---|
| Effort | 3 | 3 | 2 | 1 |
| Pas d'expiration | 3 | 3 | 3 | 2 |
| Déploiement auto | 2 | 3 | 3 | 2 |
| Attente du jury | 2 | 1 | 2 | 2 |
| UE | 1 | 3 | 2 | 3 |
| Réversibilité | 1 | 3 | 2 | 2 |
| **Total** | | **32** | **29** | **22** |

## Décision

**Option A** : une image Docker sur Render (Frankfurt, instance Free). FastAPI sert l'API et le front construit, à la même adresse.
Elle l'emporte sur B par l'effort : un seul service, pas de CORS.
Pas de base de données : personne ne relit les briefs pendant la démo.

## Stratégie de déploiement

- **Déclenchement** : à chaque push sur `main`, après une PR depuis `develop` avec la CI verte.
- **Secrets** : dans la console Render uniquement, `.env` exclu de l'image.
- **Base** : aucune pour l'instant.
- **IA** : le cache (ADR 0005).
- **Vérification** : `/health`, puis le parcours de démo en 4G.
- **Retour arrière** : redéployer la version précédente depuis Render.

## Conséquences

- **+** 0 €, un seul service, ce qui tourne est ce qui est sur `main`.
- **−** Le site met environ une minute à se réveiller après 15 min sans visite. Les briefs sont perdus au redémarrage. L'IA ne répond que sur les parcours de démo.
- **À revoir si** l'offre de Render change, ou si les briefs doivent être conservés : on ajoute alors une base Neon.
