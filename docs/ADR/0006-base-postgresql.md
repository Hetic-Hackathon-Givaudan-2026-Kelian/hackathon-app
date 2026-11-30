# ADR 0006 — Les données dans PostgreSQL

- **Statut** : acceptée
- **Date** : 30/11/2026
- **Décideur** : Kelian Halleray (tech lead)

## Contexte

Avec l'espace client, les demandes doivent être relues et durer jusqu'au 31 décembre.
Sur Render, le disque est effacé à chaque mise en veille : les fichiers JSON (ADR 0004) perdent les demandes, et une base dans l'image aussi.
La connexion de démo vérifiait le mot de passe dans le navigateur.

## Options

| Option | Problème |
|---|---|
| Fichiers JSON (actuel) | Effacés à chaque mise en veille |
| SQLite dans l'image | Même disque, même problème |
| PostgreSQL Render | Gratuit 30 jours seulement, expire en décembre |
| **PostgreSQL Neon** | Mise en veille après 5 min : la première requête est plus lente |

## Décision

PostgreSQL : le conteneur Postgres local en dev, **Neon** (Francfort, offre gratuite) en production.
L'adresse se donne par `DATABASE_URL`, saisie dans la console Render, jamais dans l'image.

Un adaptateur `PostgresBriefStore` remplace l'adaptateur fichier derrière `BriefRepository` : les routes des demandes ne changent pas.
Une demande est rangée en JSON (`jsonb`), avec à côté les colonnes qui servent à chercher et trier (client, date, étape) : pas de tables à maintenir pour les arômes ou l'historique.
Les comptes vont dans une table `users`, avec un mot de passe haché (PBKDF2). La connexion passe par `POST /auth/login`.

Le schéma, les données de démo et les comptes de test sont dans `db/init/`, joués une fois par `scripts/init_db.py`.

## Conséquences

- **+** Les demandes et les commandes durent jusqu'au 31 décembre, même après une mise en veille.
- **+** Le mot de passe n'est plus dans le code du front.
- **−** Un service de plus à surveiller, et une première requête lente si Neon dort.
- **−** Les essais restent en base : `scripts/init_db.py --reset` remet la démo à zéro entre deux tests.
- **À revoir si** Givaudan déploie l'outil pour de vrai : connexion par son annuaire clients, avec sessions ou jetons.