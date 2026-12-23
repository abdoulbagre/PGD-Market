# PGD DIGITAL --- Cahier des décisions techniques

**Date :** 22 décembre 2026\
**Statut :** Base d'architecture validée pour la reconstruction du site

## 1. Objectif du projet

Reconstruire PGD DIGITAL sous la forme d'une librairie numérique moderne,
rapide, professionnelle et responsive, dédiée à la vente de livres
numériques.

Le nouveau site doit offrir une expérience d'achat simple et soignée,
tout en s'appuyant sur Chariow pour les données commerciales, le
checkout, le paiement et la livraison.

## 2. Technologies retenues

La stack validée est **Astro + React**.

  -----------------------------------------------------------------------
  Technologie                         Rôle
  ----------------------------------- -----------------------------------
  Astro                               Structure principale du site, pages
                                      performantes et référencement

  React                               Composants interactifs lorsque cela
                                      est utile

  TypeScript                          Typage et fiabilité du code

  Tailwind CSS                        Mise en forme et interface
                                      responsive

  Netlify                             Hébergement et fonctions serveur

  API Chariow                         Source des données des produits et
                                      intégration commerciale
  -----------------------------------------------------------------------

React ne doit pas être utilisé partout par défaut : les pages et
composants simples peuvent rester en Astro. React sera réservé aux
interactions qui le justifient.

## 3. Chariow : source unique des données commerciales

**Chariow est la source de vérité du catalogue.**

Les informations affichées sur PGD DIGITAL doivent être récupérées depuis
l'API Chariow, notamment :

-   les livres numériques disponibles ;
-   les identifiants réels des produits ;
-   les titres et descriptions ;
-   les images ou couvertures ;
-   les prix ;
-   les devises ;
-   les informations de disponibilité et les autres données commerciales
    effectivement fournies par l'API.

Les données ne doivent pas être recopiées dans un catalogue local
maintenu manuellement. Le site doit afficher les informations issues de
Chariow.

Si une information n'est pas fournie par l'API, ne pas inventer sa
valeur : il faudra définir explicitement son traitement après
vérification de la documentation et des réponses réelles de l'API.

## 4. Identifiants Chariow et checkout

L'identifiant du produit doit être celui qui est réellement fourni par
l'API Chariow.

Parcours prévu :

1.  Le site récupère les produits depuis l'API Chariow.
2.  Il affiche les livres dans la boutique.
3.  Lorsqu'un visiteur choisit un livre, le site conserve l'identifiant
    Chariow correspondant.
4.  Au clic sur le bouton d'achat, cet identifiant est utilisé pour
    demander ou ouvrir la session de checkout Chariow, selon le
    mécanisme prévu par l'API.
5.  Le client poursuit son achat dans le checkout Chariow correspondant
    au bon produit.

**Règle impérative :** ne pas générer d'identifiant produit local pour
remplacer celui de Chariow. Ne pas modifier, transformer ou associer le
mauvais identifiant au moment du checkout.

Les noms exacts des endpoints, les paramètres requis et le mécanisme de
création/ouverture de session checkout devront être confirmés à partir
de la documentation officielle Chariow et des réponses réelles de l'API
avant l'implémentation.

## 5. Paiement et livraison

Chariow prend en charge le parcours commercial après le passage au
checkout :

-   le checkout ;
-   le paiement, selon les moyens proposés et configurés dans Chariow ;
-   le traitement de la commande ;
-   la livraison du livre numérique au client, selon le fonctionnement
    de Chariow.

PGD DIGITAL est la vitrine et le point d'entrée vers le checkout. **Le
site ne doit pas reconstruire un système parallèle de paiement ou de
livraison.**

Il n'est donc pas prévu de développer, dans PGD DIGITAL, un système
maison de confirmation de paiement, de génération de liens de
téléchargement ou de livraison des fichiers, puisque cette
responsabilité est confiée à Chariow.

## 6. Architecture générale

``` text
                    API CHARIOW
                         |
             Netlify Functions / serveur
             (accès sécurisé à l’API)
                         |
                 ASTRO + REACT
                         |
                  BOUTIQUE PGD
                         |
             Catalogue dynamique Chariow
                         |
              Sélection d’un livre
                         |
              ID réel du produit Chariow
                         |
              Session / checkout Chariow
                         |
                Paiement sur Chariow
                         |
             Livraison par Chariow
```

### Sécurité

-   La clé API Chariow doit rester côté serveur.
-   Elle ne doit jamais être exposée dans le JavaScript exécuté dans le
    navigateur, dans le HTML public ou dans le dépôt Git.
-   Les appels nécessitant un secret doivent passer par une fonction
    serveur Netlify.
-   Les fonctions serveur doivent valider les paramètres reçus et
    utiliser les identifiants de produits issus des données Chariow.
-   Les variables secrètes doivent être configurées dans l'environnement
    Netlify.

## 7. Éléments volontairement exclus

La nouvelle version ne doit pas intégrer :

-   un tableau de bord administrateur PGD pour gérer les livres ;
-   une base de données locale pour stocker le catalogue ;
-   un catalogue de produits codé en dur comme source de vérité ;
-   un système de paiement parallèle à Chariow ;
-   un système de livraison ou de téléchargement parallèle à Chariow ;
-   une logique locale qui remplace les prix ou les devises fournis par
    Chariow.

La gestion des livres et des informations commerciales se fait depuis
Chariow.

## 8. Direction visuelle

L'identité visuelle retenue est **minimaliste, moderne et
professionnelle**.

Principes attendus :

-   interface claire et élégante ;
-   mise en valeur des couvertures des livres ;
-   hiérarchie typographique lisible ;
-   navigation simple ;
-   boutons d'achat bien visibles ;
-   animations discrètes et utiles ;
-   adaptation complète aux téléphones, tablettes et ordinateurs ;
-   bonnes performances et attention au référencement naturel.

Le design doit être travaillé sans ajouter de complexité technique
inutile.

## 9. Méthode de travail et précautions

La reconstruction doit respecter les décisions de ce document.

Avant toute implémentation :

1.  Examiner le projet existant et identifier les éléments
    réutilisables.
2.  Consulter la documentation officielle de l'API Chariow.
3.  Vérifier les réponses réelles de l'API, les champs disponibles et la
    pagination éventuelle.
4.  Confirmer le mécanisme exact permettant d'ouvrir une session
    checkout avec l'ID Chariow.
5.  Définir les routes et les composants du nouveau site.
6.  Construire et tester progressivement, sans exposer les secrets.

Toute modification du fonctionnement commercial doit être justifiée par
les exigences de l'API Chariow. Ne pas supposer l'existence d'un
endpoint ou d'un paramètre qui n'a pas été vérifié.

## 10. Décisions déjà validées

-   [x] Reconstruction complète de PGD DIGITAL.
-   [x] Site consacré aux livres numériques.
-   [x] Direction visuelle minimaliste.
-   [x] Astro comme framework principal.
-   [x] React pour les composants interactifs utiles.
-   [x] TypeScript.
-   [x] Tailwind CSS.
-   [x] Netlify pour l'hébergement et les fonctions serveur.
-   [x] API Chariow comme source unique des données commerciales.
-   [x] Les prix et les devises proviennent de Chariow.
-   [x] Les identifiants produits réels de Chariow servent au parcours
    checkout.
-   [x] Chariow gère le checkout, le paiement et la livraison après
    l'achat.
-   [x] Aucun tableau de bord administrateur PGD.
-   [x] Aucune base de données locale pour le catalogue.
-   [x] Aucun système parallèle de paiement ou de livraison.

## 11. Points techniques à confirmer avant codage

Ces points ne remettent pas en cause les décisions ci-dessus. Ils
devront être vérifiés dans la documentation et les réponses de l'API :

-   endpoint exact pour récupérer le catalogue public ;
-   structure exacte des objets produits et identifiants ;
-   pagination, filtres et statut des produits ;
-   champs exacts pour les prix, devises, images et disponibilité ;
-   endpoint et paramètres exacts pour créer ou ouvrir une session
    checkout ;
-   format de la réponse checkout et URL à ouvrir ;
-   règles de cache et fréquence de rafraîchissement du catalogue.

------------------------------------------------------------------------

**Règle directrice du projet :** PGD DIGITAL présente les livres et guide
le client vers l'achat. Chariow fournit les données commerciales, ouvre
le checkout et prend en charge le paiement ainsi que la livraison du
livre numérique.

# 12. Autorisation de construction autonome accordée à Copilot

## 12.1 Mission

Copilot est chargé d'agir comme développeur principal pour construire intégralement le nouveau site PGD DIGITAL, en respectant le présent document.

L'autorisation couvre la conception technique, la création du projet, le développement, les tests, les corrections et la préparation d'une version complète et fonctionnelle.

## 12.2 Autorisations de travail

Copilot est autorisé à avancer de manière autonome, sans demander une validation à chaque étape, pour les opérations ordinaires nécessaires au développement :

- créer, organiser, déplacer ou modifier les fichiers et dossiers nécessaires au nouveau projet ;
- installer et configurer les dépendances nécessaires ;
- configurer Astro, React, TypeScript, Tailwind CSS et Netlify ;
- développer les pages, composants, styles et interactions ;
- concevoir une interface minimaliste, moderne, professionnelle et responsive ;
- intégrer l'API Chariow conformément à sa documentation officielle ;
- créer les fonctions serveur nécessaires à l'intégration ;
- corriger les erreurs de code et de configuration ;
- exécuter les vérifications, tests et commandes de build ;
- améliorer les performances, l'accessibilité et le référencement ;
- prendre les décisions techniques secondaires nécessaires, à condition qu'elles respectent les décisions et restrictions de ce document.

Copilot doit privilégier les solutions simples, maintenables, sécurisées et adaptées à la stack validée. Il ne doit pas ajouter de dépendances ou de complexité sans utilité réelle.

## 12.3 Restrictions obligatoires

Les règles suivantes ne peuvent pas être modifiées par Copilot de sa propre initiative :

1. Chariow reste la source unique des données commerciales.
2. Les livres, identifiants, titres, descriptions, couvertures, prix, devises et disponibilités proviennent de l'API Chariow, selon les champs réellement disponibles.
3. Les identifiants réels des produits Chariow doivent être conservés et utilisés pour le checkout.
4. Chariow gère le checkout, le paiement et la livraison après l'achat.
5. Aucun catalogue local manuel ne doit devenir une source concurrente de vérité.
6. Aucun tableau de bord administrateur PGD ne doit être créé.
7. Aucune base de données locale ne doit être ajoutée pour gérer le catalogue.
8. Aucun système parallèle de paiement, de confirmation de paiement, de téléchargement ou de livraison ne doit être développé.
9. Aucune devise, aucun prix et aucune donnée commerciale ne doivent être inventés ou imposés localement.
10. Aucun endpoint, paramètre, champ ou comportement de l'API Chariow ne doit être supposé sans vérification.
11. Aucune clé API, aucun jeton et aucun secret ne doivent être exposés dans le frontend, les fichiers publics ou le dépôt Git.
12. Ne pas remplacer une intégration réelle par une simulation ou des données fictives en prétendant qu'elle est fonctionnelle.

## 12.4 Gestion des informations manquantes et des blocages

Copilot doit rechercher et vérifier les informations techniques dans la documentation officielle Chariow et dans les réponses réelles de l'API.

Si une information indispensable manque, par exemple une clé API, un accès, une permission ou une décision commerciale qui ne peut pas être déduite :

- ne pas inventer de valeur ;
- ne pas créer de fausse intégration ;
- ne pas contourner les restrictions ;
- poursuivre les parties indépendantes du blocage lorsque c'est possible ;
- consigner clairement ce qui manque, pourquoi c'est nécessaire et comment le fournir.

Copilot peut prendre seul les décisions techniques ordinaires. Il ne doit toutefois pas prendre une décision commerciale ou de sécurité à la place du propriétaire du projet.

## 12.5 Actions qui nécessitent une validation humaine

L'autorisation de construction autonome ne vaut pas autorisation de réaliser des opérations sensibles ou irréversibles.

Copilot ne doit pas, sans validation explicite :

- publier ou déployer une nouvelle version en production ;
- modifier, supprimer ou remplacer des secrets et variables d'environnement de production ;
- effectuer des opérations sur le compte Chariow ou modifier les produits, prix, devises, moyens de paiement ou paramètres commerciaux ;
- supprimer des données, fichiers ou ressources existantes lorsqu'une récupération n'est pas garantie ;
- écraser une configuration de production ou une ressource externe ;
- lancer une opération payante, souscrire à un service ou engager une dépense ;
- pousser des changements vers un dépôt distant ou modifier les paramètres du dépôt si cela entraîne un effet externe non réversible.

Avant toute action de cette catégorie, Copilot doit expliquer l'action, ses conséquences et attendre une validation explicite.

## 12.6 Préservation du projet et méthode d'exécution

- Examiner la structure existante avant de la modifier.
- Éviter les suppressions et refactorisations inutiles.
- Ne pas créer de copies ou de dossiers de projet parallèles sans nécessité démontrée.
- Conserver les fichiers utiles et les configurations valides.
- Travailler par étapes cohérentes et vérifier régulièrement le résultat.
- Ne pas déclarer une fonctionnalité terminée tant qu'elle n'a pas été vérifiée.
- Ne pas masquer les erreurs ou les avertissements importants.
- Documenter les choix techniques significatifs et les éventuelles limites.

## 12.7 Livrable et compte rendu final

À la fin de la construction, Copilot doit fournir un compte rendu clair comprenant :

- l'architecture finale ;
- les pages et fonctionnalités réalisées ;
- les intégrations Chariow réellement opérationnelles ;
- les principaux fichiers créés et modifiés ;
- les dépendances installées ;
- les tests, commandes de vérification et résultats obtenus ;
- les variables d'environnement nécessaires, sans afficher leurs valeurs secrètes ;
- les éventuels problèmes non résolus ;
- les actions qui restent à effectuer par le propriétaire du projet, notamment les validations de production.

## 12.8 Instruction de démarrage

Après avoir lu intégralement ce document, Copilot doit commencer par examiner le projet et son état actuel, puis construire PGD DIGITAL de manière autonome dans le cadre des autorisations et restrictions ci-dessus.

Il ne doit pas demander une validation pour chaque choix technique ordinaire. Il doit avancer jusqu'à obtenir une version complète, testée et prête à être examinée, tout en réservant les actions sensibles à une validation humaine.

---

**Portée de l'autorisation :** cette autorisation concerne la construction et les vérifications du projet. Elle ne constitue pas une autorisation générale de modifier les comptes, secrets, services payants, dépôts distants ou l'environnement de production.

