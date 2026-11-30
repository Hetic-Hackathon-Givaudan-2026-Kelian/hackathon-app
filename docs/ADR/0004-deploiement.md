# ADR 0004 — Déployer Umi sur Render, en une seule image

- **Statut** : acceptée
- **Date** : 30/11/2026
- **Décideur** : Kelian Halleray (tech lead)

## Contexte

Le jury veut un lien public qui marche sans nous, du 3 au 31 décembre.

- **0 €** : uniquement des offres gratuites, sans carte bancaire.
- **Trois briques** : le front React, l'API FastAPI, et l'IA de l'équipe data.
- **L'IA** ne peut pas être hébergée : Qwen, Ollama et ChromaDB demandent un GPU ou plus de 512 Mo. En production, elle est remplacée par un cache de vraies réponses (voir ADR 0005).
- **Les données** : les briefs sont aujourd'hui des fichiers JSON. Personne ne les relit pendant la démo (pas de tableau de bord).
- **Aucun secret** dans le dépôt ni dans l'image.
- **4 jours** pour tout livrer, avec un seul développeur.

## Critères

Écrits avant de comparer les hébergeurs.

**Éliminatoires**
- 0 €, sans carte bancaire
- Accepte un Dockerfile
- Rien n'expire avant le 31 décembre

**Pondérés** (note de 1 à 3 × poids)

| Critère | Poids | Pourquoi ce poids |
|---|---|---|
| Effort jusqu'au premier déploiement | 3 | 4 jours, un seul dev |
| Pas d'expiration ni de crédit à surveiller | 3 | Le lien doit tenir un mois sans nous |
| Déploiement automatique depuis main, retour arrière | 2 | main = ce qui est en ligne |
| Temps d'attente du jury (mise en veille) | 2 | Première impression |
| Données dans l'UE | 1 | Bonne pratique, données de démo seulement |
| Réversibilité | 1 | Pouvoir changer d'hébergeur |

## Options

Offres relevées le 30/11/2026 sur les pages des hébergeurs.

**Éliminées d'office**
- **Koyeb** : carte bancaire exigée (pré-autorisation de 29 $).
- **Fly.io, Google Cloud Run** : carte bancaire exigée.
- **Railway** : un crédit mensuel ; s'il est épuisé, les services s'arrêtent jusqu'au mois suivant.

**Notées**

| Critère | Poids | A. Render, une image | B. Vercel (front) + Render (API) | C. Azure for Students |
|---|---|---|---|---|
| Effort | 3 | 3 | 2 | 1 |
| Pas d'expiration | 3 | 3 | 3 | 2 |
| Déploiement auto, retour arrière | 2 | 3 | 3 | 2 |
| Attente du jury | 2 | 1 | 2 | 2 |
| Données dans l'UE | 1 | 3 | 2 | 3 |
| Réversibilité | 1 | 3 | 2 | 2 |
| **Total** | | **32** | **29** | **22** |

- **A** : un seul service. Render construit le Dockerfile à chaque push sur main. Offre gratuite : 512 Mo, 0,1 CPU, mise en veille après 15 min sans visite, réveil en une minute environ.
- **B** : le front s'affiche tout de suite et peut annoncer « le serveur se réveille », mais il faut deux services, configurer le CORS et fixer l'adresse de l'API à la construction.
- **C** : un crédit de 100 $ sans carte, mais une console complexe et un crédit à surveiller jusqu'au 31 décembre.

A et B sont proches. A l'emporte sur l'effort : un seul service, pas de CORS, et l'image est déjà testée.

## Décision

**Architecture A** : une seule image Docker sur **Render** (région Frankfurt, instance Free).
FastAPI sert l'API et le front construit (`vite build`) à la même adresse.

**Pas de base de données managée** pour l'instant : les briefs restent des fichiers, dans le disque du conteneur.

## Stratégie de déploiement

- **Déclenchement** : Render construit et déploie à chaque push sur `main`. On n'y arrive que par une PR depuis `develop`, CI verte.
- **Image** : multi-étapes (Node pour construire le front, Python pour l'API), sans root, port lu dans `PORT`.
- **Secrets** : aucun dans le dépôt ni dans l'image (`.dockerignore` exclut les `.env`). La configuration (`AGENT_ENGINE`…) se saisit dans la console Render. Seul le tech lead y a accès.
- **Base** : aucune. Si les briefs doivent survivre, on branche une base Neon derrière un port de stockage, sans toucher au front.
- **IA** : servie depuis le cache (ADR 0005). Une demande hors du cache affiche un message clair.
- **Vérification** : `/health`, puis le parcours de démo, sur téléphone en 4G et en navigation privée.
- **Retour arrière** : redéployer la version précédente depuis la console Render.

## Conséquences

- **Positives** : 0 €, sans carte ; un seul service, une seule adresse ; ce qui tourne est ce qui est sur `main`.
- **Négatives, acceptées** :
  - après 15 min sans visite, tout le site met environ une minute à se réveiller (on le réveille avant la démo) ;
  - le disque est effacé à chaque redéploiement ou mise en veille : les briefs envoyés ne sont pas conservés ;
  - l'IA ne répond pas en direct, seulement sur les parcours de démo.
- **À revoir si** : l'offre gratuite de Render change avant le 31 décembre, ou si les briefs doivent être relus (tableau de bord) — on ajoute alors une base Neon.
