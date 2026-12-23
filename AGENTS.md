# AGENTS.md — PGD DIGITAL

## Instruction prioritaire

Avant toute intervention, lis intégralement :

1. `PGD-DIGITAL-decisions-techniques.md` — document maître du projet.
2. Les fichiers `SKILL.md` pertinents dans `.agents/skills/`.

Le document maître contient les décisions validées, les autorisations accordées à Copilot et les actions nécessitant une validation humaine. Ce fichier `AGENTS.md` ne le remplace pas et ne doit jamais le contredire.

## Hiérarchie des consignes

- Respecter en priorité les décisions et restrictions du document maître.
- Utiliser les Skills comme guides spécialisés, uniquement lorsqu'ils sont pertinents et compatibles avec le document maître.
- En cas de contradiction, ne pas choisir arbitrairement : respecter la règle la plus restrictive et signaler le conflit dans le compte rendu.
- Ne jamais considérer un exemple générique d'un Skill comme une autorisation d'ajouter une technologie ou une fonctionnalité exclue du projet.

## Contexte technique validé

- Projet : PGD DIGITAL, reconstruction complète d'une librairie numérique consacrée aux livres numériques.
- Framework principal : Astro.
- Interactivité : React uniquement lorsqu'elle est réellement utile.
- Langage : TypeScript.
- Styles : Tailwind CSS.
- Hébergement et fonctions serveur : Netlify.
- Source unique des données commerciales : API Chariow.

## Règles non négociables

- Chariow est la source unique des données commerciales : produits, identifiants, titres, descriptions, couvertures, prix, devises et disponibilités, selon les données réellement fournies par son API.
- Conserver les véritables identifiants de produits Chariow et les utiliser pour le parcours checkout.
- Chariow gère le checkout, le paiement, le traitement de commande et la livraison numérique.
- Ne pas créer de catalogue local manuel concurrent, de base de données locale pour le catalogue, de tableau de bord administrateur PGD, ni de système parallèle de paiement ou de livraison.
- Ne jamais inventer de données commerciales, d'endpoint, de paramètre, de champ API ou de comportement Chariow.
- Vérifier la documentation officielle et les réponses réelles de l'API avant toute intégration.
- Garder les clés API et secrets côté serveur, dans les variables d'environnement Netlify appropriées. Ne jamais les exposer au navigateur, aux fichiers publics, aux journaux ou au dépôt Git.
- Ne pas prétendre qu'une intégration ou une fonctionnalité fonctionne sans l'avoir testée.

## Méthode de travail

1. Examiner l'état réel du projet avant de modifier des fichiers.
2. Lire le document maître et les Skills pertinents.
3. Vérifier les documentations officielles et les versions réellement installées.
4. Avancer de façon autonome sur les tâches ordinaires autorisées par le document maître.
5. Privilégier des solutions simples, maintenables, accessibles, performantes et adaptées à Astro/Netlify.
6. Éviter les dépendances, abstractions, refactorisations et suppressions sans utilité démontrée.
7. Tester les changements et corriger les régressions.
8. Signaler les blocages sans fabriquer de solution fictive.

## Validation humaine obligatoire

Respecter les actions soumises à validation humaine dans la section 12.5 du document maître. En particulier, ne pas déployer en production, modifier les secrets de production, modifier le compte ou les paramètres commerciaux Chariow, engager une dépense, effectuer une suppression irréversible ou pousser des changements distants ayant un effet externe sans autorisation explicite.

## Compte rendu

À la fin d'une étape significative, indiquer :
- les fichiers créés ou modifiés ;
- les décisions techniques importantes ;
- les tests réellement exécutés et leurs résultats ;
- les limites, hypothèses et blocages restants ;
- toute action nécessitant une intervention ou validation du propriétaire.

## Démarrage

Commencer par lire intégralement `PGD-DIGITAL-decisions-techniques.md` et les Skills applicables, puis examiner l'état du dépôt. Ne commencer aucune intégration Chariow avant d'avoir vérifié la documentation officielle et les réponses réelles de l'API.
