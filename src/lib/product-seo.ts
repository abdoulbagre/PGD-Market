import type { ChariowProduct } from "./chariow-schemas";
import { descriptionText } from "./product-content";

export interface ProductSeoMetadata {
  title: string;
  description: string;
}

const approvedProductMetadata = new Map<string, ProductSeoMetadata>([
  [
    "10K Abonnés TikTok en 7 Jours 📈",
    {
      title: "10K Abonnés TikTok en 7 Jours 📈 — Guide PDF | PGD DIGITAL",
      description:
        "Un guide PDF consacré à TikTok : optimiser votre profil, trouver des idées de contenu, créer des vidéos engageantes et organiser une routine de publication.",
    },
  ],
  [
    "Guide Pratique du Marketing avec l’IA",
    {
      title: "Guide Pratique du Marketing avec l’IA | PGD DIGITAL",
      description:
        "Un guide PDF sur le marketing avec l’IA : contenus, idées d'offres, compréhension de l'audience, campagnes marketing et tâches répétitives.",
    },
  ],
]);

export function getProductSeoMetadata(
  productName: string,
  productDescription: string | null,
): ProductSeoMetadata {
  const approvedMetadata = approvedProductMetadata.get(productName);
  if (approvedMetadata) {
    return approvedMetadata;
  }

  const description = descriptionText(productDescription);
  const descriptionCharacters = Array.from(description);

  return {
    title: `${productName} | PGD DIGITAL`,
    description:
      descriptionCharacters.length > 160
        ? `${descriptionCharacters.slice(0, 157).join("").trimEnd()}…`
        : description || productName,
  };
}

export function createProductStructuredData(
  product: ChariowProduct,
  options: {
    canonicalUrl: string;
    siteUrl: string;
    productName: string;
    description: string;
    category: string | null;
  },
) {
  const image = product.pictures.cover ?? product.pictures.thumbnail;
  const productNode = {
    "@type": "Product",
    "@id": `${options.canonicalUrl}#product`,
    name: options.productName,
    productID: product.id,
    ...(options.description ? { description: options.description } : {}),
    ...(image ? { image } : {}),
    ...(options.category ? { category: options.category } : {}),
    offers: {
      "@type": "Offer",
      url: options.canonicalUrl,
      price: product.pricing.current_price.value,
      priceCurrency: product.pricing.current_price.currency,
      seller: { "@id": `${options.siteUrl}#organization` },
    },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      productNode,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "La sélection",
            item: new URL("/#catalogue", options.siteUrl).href,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: options.productName,
            item: options.canonicalUrl,
          },
        ],
      },
    ],
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
