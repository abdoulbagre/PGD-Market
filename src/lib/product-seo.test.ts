import { describe, expect, it } from "vitest";
import type { ChariowProduct } from "./chariow-schemas";
import {
  createProductStructuredData,
  getProductSeoMetadata,
  serializeJsonLd,
} from "./product-seo";

const product: ChariowProduct = {
  id: "prd_real123",
  name: "Guide pratique",
  slug: null,
  description: "<p>Une description réelle.</p>",
  type: "downloadable",
  category: { value: "education_and_learning", label: "Education & Learning" },
  status: "published",
  is_free: false,
  pictures: {
    thumbnail: null,
    cover: "https://images.example.test/cover.png",
  },
  pricing: {
    type: "one_time",
    current_price: { value: 3999, formatted: "3 999 FCFA", currency: "XOF" },
    price: null,
    price_off: null,
  },
  access_mode: null,
  rating: null,
  sales_count: null,
  on_sale_until: null,
  has_variant_pricing: false,
  quantity: null,
};

describe("product SEO metadata", () => {
  it("uses the approved metadata for the matching Chariow product names", () => {
    expect(
      getProductSeoMetadata(
        "10K Abonnés TikTok en 7 Jours 📈",
        "<p>Description actualisée depuis Chariow.</p>",
      ),
    ).toEqual({
      title: "10K Abonnés TikTok en 7 Jours 📈 — Guide PDF | PGD DIGITAL",
      description:
        "Un guide PDF consacré à TikTok : optimiser votre profil, trouver des idées de contenu, créer des vidéos engageantes et organiser une routine de publication.",
    });

    expect(
      getProductSeoMetadata(
        "Guide Pratique du Marketing avec l’IA",
        "<p>Description actualisée depuis Chariow.</p>",
      ),
    ).toEqual({
      title: "Guide Pratique du Marketing avec l’IA | PGD DIGITAL",
      description:
        "Un guide PDF sur le marketing avec l’IA : contenus, idées d'offres, compréhension de l'audience, campagnes marketing et tâches répétitives.",
    });
  });

  it("builds fallback metadata only from the current product data", () => {
    expect(
      getProductSeoMetadata(
        "Autre ressource",
        "<p>Son contenu propre et réel.</p>",
      ),
    ).toEqual({
      title: "Autre ressource | PGD DIGITAL",
      description: "Son contenu propre et réel.",
    });
  });

  it("maps only real product fields to Product, Offer and breadcrumb data", () => {
    const data = createProductStructuredData(product, {
      canonicalUrl: "https://pgd-market.netlify.app/produits/prd_real123",
      siteUrl: "https://pgd-market.netlify.app",
      productName: "Guide pratique",
      description: "Une description réelle.",
      category: "Éducation et apprentissage",
    });
    const parsed = JSON.parse(serializeJsonLd(data));
    const [productNode, breadcrumb] = parsed["@graph"];

    expect(productNode).toMatchObject({
      "@type": "Product",
      productID: "prd_real123",
      image: "https://images.example.test/cover.png",
      description: "Une description réelle.",
      offers: {
        "@type": "Offer",
        price: 3999,
        priceCurrency: "XOF",
      },
    });
    expect(productNode).not.toHaveProperty("aggregateRating");
    expect(productNode.offers).not.toHaveProperty("availability");
    expect(breadcrumb.itemListElement[1]).toMatchObject({
      name: "Guide pratique",
      item: "https://pgd-market.netlify.app/produits/prd_real123",
    });
  });

  it("escapes script-closing content while preserving JSON values", () => {
    const value = { name: "</script><script>alert(1)</script>" };
    const serialized = serializeJsonLd(value);

    expect(serialized).not.toContain("</script>");
    expect(JSON.parse(serialized)).toEqual(value);
  });
});
