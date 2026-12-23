import { describe, expect, it, vi } from "vitest";
import type { ChariowProduct } from "./chariow-schemas";
import { ChariowError, type ProductPage } from "./chariow";
import { createSitemapResponse } from "./sitemap";

function product(
  id: string,
  overrides: Partial<ChariowProduct> = {},
): ChariowProduct {
  return {
    id,
    name: "Ressource",
    slug: null,
    description: null,
    type: "downloadable",
    category: { value: "education_and_learning", label: "Education & Learning" },
    status: "published",
    is_free: false,
    pictures: { thumbnail: null, cover: null },
    pricing: {
      type: "one_time",
      current_price: { value: 1000, formatted: "1,000 F CFA", currency: "XOF" },
      price: null,
      price_off: null,
    },
    has_variant_pricing: false,
    quantity: null,
    ...overrides,
  };
}

function productPage(
  products: ChariowProduct[],
  nextCursor: string | null = null,
): ProductPage {
  return { products, nextCursor };
}

describe("createSitemapResponse", () => {
  it("includes the homepage and all products across Chariow pages", async () => {
    const getPage = vi
      .fn<(cursor?: string) => Promise<ProductPage>>()
      .mockResolvedValueOnce(
        productPage(
          [
            product("prd_real_1"),
            product("prd_draft_1", { status: "draft" }),
            product("prd_other_category", {
              category: { value: "business", label: "Business" },
            }),
            product("prd_other_type", { type: "service" }),
          ],
          "page-2",
        ),
      )
      .mockResolvedValueOnce(
        productPage([product("prd_draft_2", { status: "suspended" })], "page-3"),
      )
      .mockResolvedValueOnce(
        productPage([product("prd_real_2", { quantity: null })]),
      );

    const response = await createSitemapResponse(
      new URL("https://pgd-market.netlify.app"),
      getPage,
    );
    const xml = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/xml");
    expect(xml).toContain("<loc>https://pgd-market.netlify.app/</loc>");
    expect(xml).toContain(
      "<loc>https://pgd-market.netlify.app/produits/prd_real_1</loc>",
    );
    expect(xml).toContain(
      "<loc>https://pgd-market.netlify.app/produits/prd_real_2</loc>",
    );
    expect(xml).not.toContain("prd_draft_1");
    expect(xml).not.toContain("prd_draft_2");
    expect(xml).not.toContain("prd_other_category");
    expect(xml).not.toContain("prd_other_type");
    expect(xml).not.toContain("/api/");
    expect(xml).not.toContain("<lastmod>");
    expect(getPage).toHaveBeenNthCalledWith(1, undefined);
    expect(getPage).toHaveBeenNthCalledWith(2, "page-2");
    expect(getPage).toHaveBeenNthCalledWith(3, "page-3");
  });

  it("does not return a partial sitemap when Chariow is unavailable", async () => {
    const getPage = vi
      .fn<(cursor?: string) => Promise<ProductPage>>()
      .mockResolvedValueOnce(productPage([product("prd_real_1")], "page-2"))
      .mockRejectedValueOnce(new ChariowError("network"));

    const response = await createSitemapResponse(
      new URL("https://pgd-market.netlify.app"),
      getPage,
    );

    expect(response.status).toBe(502);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const body = await response.text();
    expect(body).toContain("indisponibles");
    expect(body).not.toContain("<urlset");
    expect(getPage).toHaveBeenCalledTimes(2);
  });

  it("rejects a repeated pagination cursor rather than looping forever", async () => {
    const getPage = vi
      .fn<(cursor?: string) => Promise<ProductPage>>()
      .mockResolvedValue(productPage([product("prd_real_1")], "page-2"));

    const response = await createSitemapResponse(
      new URL("https://pgd-market.netlify.app"),
      getPage,
    );

    expect(response.status).toBe(502);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(getPage).toHaveBeenCalledTimes(2);
  });
});
