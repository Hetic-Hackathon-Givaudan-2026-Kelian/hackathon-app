# Rétrospective : l'IA

- Équipe : Peanuts - Equipe 08
- Auteurs : Kelian

## Ce que j'ai appris

L'équipe Data a utilisé le modèle Qwen2.5:1.5b, au vu des machines qui n'étaient pas assez performantes. Je me suis rendu compte que les modèles plus petits n'arrivaient pas à utiliser les outils que je leur fournissais avec Pydantic AI (j'avais fait des tests en local). Pour mes tests, j'ai utilisé Qwen 3.5 4B, mais pour le cache, le petit modèle suffisait : le RAG l'aidait énormément sur la récupération des données. Pour savoir si les réponses du modèle étaient bonnes, on vérifiait principalement la cohérence par rapport au contexte qui lui était donné, et on faisait des tests de parcours avec plusieurs cas différents.

## Ce que j'ai construit pour la Data/IA, ou avec elle

Voici les différents éléments que j'ai construits pour les Data/IA :
- le client avec mode factice : #21, le 11/11 ;
- l'adaptateur `data_api` : #27, le 12/11 ;
- le cache : ADR 0005, #61 et #70, entre le 30/11 et le 1/12 ;
- le déploiement : ADR 0004, le 30/11.

## Mes nouvelles compétences en IA

Il y a deux semaines, je ne savais pas du tout brancher un agent qui appelle des outils (ce que j'ai pu faire avec Pydantic AI), je ne savais pas faire tourner un modèle en local avec Ollama. Mettre les réponses d'IA en cache ne me serait également jamais venu à l'esprit, et j'ai également fait la connaissance du RAG.

## L'IA dans de futurs projets

Dans Umi, l'IA sert à guider le client par des questions jusqu'au bon arôme. Un simple formulaire ne pourrait pas faire pareil, car le client n'est pas un expert en termes d'arômes, et il aura forcément en tête une façon de s'exprimer plus générique. Un formulaire serait fixe, et attendrait de vraies valeurs. La synthèse du brief est faite sans IA, avec des phrases toutes faites : les réponses du client sont déjà rangées, donc pas besoin d'un modèle, et au moins rien n'est inventé.

## L'IA pour coder

J'ai utilisé un LLM depuis le navigateur et pas un agent. J'ai fait ça pour ne pas lâcher le contexte et parcourir moi-même chaque fichier, pour vraiment comprendre ce qui doit être manipulé et pourquoi. Avec un agent, on a vite la satisfaction de le laisser faire les choses, et je voulais apprendre malgré tout.

La règle n°1 de mon AGENTS.md disait que le code était écrit par le tech lead. En semaine 2, je l'ai lâchée à cause du temps : une bonne partie du code venait du LLM, et moi je relisais, testais et fusionnais.

Ce qui a marché : la vitesse. Les 1er et 2 décembre, on a pu traiter les retours des tests utilisateurs et des products en plus de 40 PR (#79 à #124).

Ce qui a échoué : le LLM affirme parfois des choses fausses avec assurance. Il m'a dit avoir testé les adresses de livraison de plusieurs comptes de démo alors qu'il n'en avait testé qu'une, et il m'a donné des informations fausses sur les offres gratuites de Fly.io et Railway. Je l'ai repéré en vérifiant moi-même, et en lui faisant refaire le test.

## Les risques à surveiller, en tech-lead

1. La charge de relecture

J'ai eu plus de 40 PR en deux jours, les 1er et 2 décembre, à relire et fusionner seul.

2. Le code non compris

J'ai dû revoir certains fichiers ligne par ligne pour être sûr de pouvoir les expliquer. Je devrais ajouter une règle : on ne fusionne pas une PR qu'on ne sait pas expliquer.

3. Les erreurs qui ont l'air vraies

Le LLM peut affirmer qu'un test est fait ou qu'une information est vraie alors que ce n'est pas le cas. Dans une équipe, je demanderais de vérifier soi-même toute affirmation du LLM avant de la reprendre, surtout un résultat de test.