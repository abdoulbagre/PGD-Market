# PGD Digital

Librairie numérique Astro, React, TypeScript et Tailwind CSS, hébergée sur
Netlify. Les livres et leurs données commerciales proviennent exclusivement de
l’API Chariow. La vitrine est présentée sous l’identité PGD DIGITAL ; les
animations respectent le réglage de réduction des mouvements du navigateur.

## Lancer le site en local

1. Installer Node.js 22.23.4 ou une version compatible, puis exécuter
   `npm install`.
2. Copier `.env.example` vers `.env` et renseigner `CHARIOW_API_KEY` avec une
   clé de développement Chariow.
3. Accorder à cette clé les scopes `products.read` et `checkout.write`.
4. Démarrer le serveur avec `npm run dev`.

Sans clé, la page s’affiche avec un état d’indisponibilité explicite ; le
catalogue n’est pas simulé.

## Vérifications

- `npm run check` — vérification Astro et TypeScript.
- `npm test` — tests de l’intégration Chariow avec réponses isolées.
- `npm run build` — build de production Netlify.

## Intégration Chariow

- Le serveur utilise `GET /v1/products` avec `category=education_and_learning`
  et `type=downloadable`, puis n’affiche que les produits publiés.
- Le checkout réinterroge le catalogue et vérifie le véritable identifiant,
  l’état de publication et la disponibilité avant d’appeler `POST /v1/checkout`.
- L’API exige e-mail, prénom, nom et téléphone (numéro et code pays ISO). Le
  navigateur est redirigé vers le `payment.checkout_url` HTTPS retourné par
  Chariow ; le paiement et la livraison restent chez Chariow.
- La documentation décrit les URL de boutique comme pouvant utiliser un
  domaine personnalisé, mais ne documente pas de domaine personnalisé pour la
  page de paiement hébergée. `embed_origins` autorise l’intégration en iframe ;
  ce paramètre ne change pas le domaine ni l’identité visuelle de cette page.
  Aucun réglage API de marque blanche ou de suppression de la marque sur le
  checkout externe n’est documenté.
- Les produits à prix libre et les produits avec variantes tarifaires sont
  signalés comme non pris en charge par ce checkout API.
- En production, configurer `CHARIOW_API_KEY` dans l’environnement Netlify, avec
  les scopes `products.read` et `checkout.write`. Ne jamais la préfixer par
  `PUBLIC_` ni la placer dans le dépôt.

Le contrat API a été vérifié dans la documentation officielle et la
spécification OpenAPI : <https://chariow.dev/llms.txt>,
<https://chariow.dev/api-reference/products/list-products.md>,
<https://chariow.dev/api-reference/checkout/init-checkout.md> et
<https://chariow.dev/api-reference/authentication.md>.

Une clé de compte n’étant pas disponible dans l’environnement initial, le
catalogue réel et le checkout Chariow doivent encore être essayés avec une clé
de développement avant publication. Aucun déploiement n’est effectué.
