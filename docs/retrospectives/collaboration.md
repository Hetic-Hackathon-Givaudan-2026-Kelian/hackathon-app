# Rétrospective : la collaboration

- Équipe : Peanuts - Equipe 08
- Auteurs : Kelian
- Période : du 8 novembre au 4 décembre 2026

## Le contexte

L'équipe était composée de 5 personnes : Amine et Wafi (Data/IA) ainsi que Farah et Cynthia (Product) et Kelian (Tech lead). Les products s'occupaient principalement de la vision produit, ils ont rédigé les différentes issues en collaboration avec le tech-lead, ont réalisé la maquette sur Figma. Les Data/IA ont mis en place l'API avec le RAG permettant la communication de leur système avec le backend de Umi, tout en respectant le schéma OpenAPI.

## La chronologie

| Date | Moment clé | Lien |
|---|---|---|
| 08/11 | Fondations : architecture hexagonale, agent derrière `AgentPort`, flux SSE | commits du 08/11 |
| 09/11 | Choix de la pile, pensé pour que la Data puisse lire le code (Python) | [ADR 0001](../ADR/0001-choix-de-la-pile.md) |
| 10/11 | Contrat d'API écrit, règle de mise à jour par PR ; modèles de tickets et de PR ; tag `m1` | [ADR 0003](../ADR/0003-contrat-api-openapi.md), #6, #7 |
| 11/11 | CI GitHub Actions ; client vers l'API data avec mode factice | #14, #21 |
| 12/11 | Branchement sur l'API data, puis adaptation à sa nouvelle version (453 lignes de contrat changées) | #27, #48 |
| 30/11 | Déploiement Render, IA servie depuis un cache, base Neon | [ADR 0004](../ADR/0004-deploiement.md), [0005](../ADR/0005-cache-ia.md), [0006](../ADR/0006-base-postgresql.md), #61, #68 |
| 01/12 | Parcours de démo pré-calculés ; premiers retours utilisateurs (N01–N13) | #77, #79 à #97 |
| 02/12 | Retours Product (F01–F13), demandes / commandes, retours de Cynthia sur le suivi | #98 à #124 |
| 03/12 | Oral avec l'intervenant ; accord sur la slide Data et la répartition de la parole | message Discord du 03/12 |
| 04/12 | Soutenance finale présentée par l'équipe, en mon absence (malade) | — |

## Avec la Data/IA

Le mode factice m'a pas mal aidé. Étant donné que les Data/IA ne connaissaient pas trop GitHub, techniquement ils étaient un peu justes, mais ils ont vite appris, ils ont dû prendre un peu de temps pour assimiler les choses. Donc ce mode factice m'a pas mal aidé pour faire des tests de mon côté le temps qu'ils mettent en place leur système. On a défini un contrat dès le départ, ce qui a permis à l'équipe de s'appuyer directement dessus pour brancher au backend.

En semaine 1, personne n'avait parlé de l'hébergement de l'IA. Je savais que ça ne tiendrait pas sur un environnement gratuit, quand on voit le prix des cartes graphiques aujourd'hui. On est passé par des réponses précalculées : les products définissent les parcours et un Data/IA lance le script depuis sa machine pour créer les réponses avec leur modèle. Avec l'équipe Data, ça s'est très bien passé humainement, c'est la première fois en études que j'ai pu avancer avec des personnes qui se donnent à 100 %, sans faire la police sans arrêt.

## Avec le Product

Initialement, on avait discuté le premier jour de l'idée d'un Akinator, mais on
était un peu tous partis dans tous les sens et au final le produit était
encore flou dans notre tête. Il fallait faire connaissance avec l'équipe et en
même temps réfléchir au produit, avec le stress de l'oral de fin de semaine.
Le lendemain on a remis les idées au clair, les workbooks nous ont pas mal
aidés à optimiser notre idée, et on en est venus à une idée beaucoup plus
claire. Les maquettes étaient réalisées sur Figma par les products.

Il n'y a pas vraiment eu de désaccord. Peut-être juste une chose : comme les
products voyaient que j'allais assez vite pour répondre aux issues, ils en
rajoutaient sans arrêt par-dessus. Il a fallu que je leur dise qu'il y avait
des priorités. On a fait une réunion tous ensemble en face à face et on a
appliqué MoSCoW sur une matrice. Je leur ai dit ce qui n'était pas prioritaire
ou pas possible dans le temps restant, et pourquoi.

## Mes décisions de tech-lead

Python plutôt que Java (ADR 0001) : les Data n'ont pas vraiment lu ni modifié
le code, mais ils ont utilisé la même stack pour leur RAG. Si aujourd'hui ils
souhaitent suivre le code, c'est possible.

L'architecture en adaptateurs m'a clairement aidé :
aucune dépendance à un service externe. C'est ce qui a
permis de brancher le cache le 30/11 sans toucher au front (ADR 0005).

Le contrat d'API écrit à la main (ADR 0003) : personne ne l'a vraiment lu.

Ce que je regrette : je pense qu'une base de données dès le début m'aurait
quand même fait gagner un peu de temps. Je suis parti sur des fichiers JSON,
et j'ai dû passer à PostgreSQL.

## La prochaine fois

1. L'hébergement de l'IA
Dès le premier jour, poser la question « où va tourner le modèle en production et combien ça coûte ? » et noter la réponse dans une ADR.
2. Les priorités
Faire le MoSCoW dès le début du projet, pas une fois que les issues s'empilent.
3. La base de données
Si le produit garde des données, partir sur une base dès le premier commit, même minimale, au lieu de fichiers JSON.