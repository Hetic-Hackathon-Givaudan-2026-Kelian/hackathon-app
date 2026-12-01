# ADR 0005 — L'IA servie depuis un cache en production

- **Statut** : acceptée
- **Date** : 30/11/2026
- **Décideur** : Kelian Halleray (tech lead)

## Contexte

L'API de l'équipe data (Qwen, Ollama, ChromaDB) ne tient pas sur l'offre gratuite de Render (ADR 0004) : il faudrait un GPU.
Le jury doit quand même voir les vraies réponses de l'IA, jusqu'au 31 décembre.

## Options

| Option | Problème |
|---|---|
| Héberger le modèle | Un GPU coûte environ 300 $ par mois |
| API commerciale (Mistral…) | Payante, et un visiteur peut vider le quota |
| Tunnel ngrok vers un PC de l'équipe | Le PC doit rester allumé un mois |
| Réponses écrites à la main | Ne montre pas ce que fait l'IA |
| **Réponses du vrai modèle, calculées à l'avance** | Retenue |

## Décision

Un troisième adaptateur, `CacheAgent`, choisi avec `AGENT_ENGINE=cache`. Le front et la route `/chat` ne changent pas.

Les products écrivent les parcours de démo dans `ia/cache/scenarios.json`. L'équipe data lance `scripts/build_cache.py` avec son API, ce qui produit `ia/cache/responses.json`, relu en PR puis chargé en base par `scripts/init_db.py` (table `cached_answers`, ADR 0006).
Chaque réponse est rangée sous une empreinte SHA-256 des messages du client, du modèle et de la version de l'API : si le modèle change, on régénère.

Une réponse hors des parcours affiche un message et propose les réponses prévues.
 Le message est enregistré (table `missed_questions`) : on voit ce que les testeurs demandent vraiment.
Le front affiche un bandeau démo et la source de chaque réponse, envoyée par l'API.

## Conséquences

- **+** 0 €, rapide, et une démo qui donne toujours les mêmes réponses.
- **+** Les réponses viennent du vrai modèle.
- **−** En ligne, le client suit les parcours prévus, guidé par des suggestions.
- **−** Il faut régénérer le cache à chaque changement de modèle, puis relancer `init_db.py` et redémarrer le service.
- **−** En ligne, le chat dépend aussi de la base : si Neon dort, la première question est plus lente.
- **À revoir si** on a un hébergement avec GPU : on repasse en `AGENT_ENGINE=data_api`, sans autre changement.