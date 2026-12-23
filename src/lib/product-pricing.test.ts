import { describe, expect, it } from "vitest";
import type { ChariowProduct } from "./chariow-schemas";
import { getProductPromotion } from "./product-pricing";

function product(overrides: Partial<ChariowProduct> = {}): ChariowProduct {
  return {
    id: "prd_real_123",
    name: "Guide",
    slug: null,
    description: null,
    type: "downloadable",
    category: { value: "education_and_learning", label: "Education & Learning" },
    status: "published",
    is_free: false,
    pictures: { thumbnail: null, cover: null },
    pricing: {
      type: "one_time",
      current_price: { value: 3999, formatted: "3,999 F CFA", currency: "XOF" },
      price: { value: 7000, formatted: "7,000 F CFA", currency: "XOF" },
      price_off: "43%",
    },
    has_variant_pricing: false,
    quantity: null,
    ...overrides,
  };
}

describe("getProductPromotion", () => {
  it("formats a valid reference price using the storefront currency format", () => {
    expect(getProductPromotion(product())).toEqual({
      referencePrice: "7\u202f000 FCFA",
      discount: "43%",
    });
  });

  it("does not show a reference price for mismatched currencies", () => {
    expect(
      getProductPromotion(
        product({
          pricing: {
            type: "one_time",
            current_price: { value: 3999, formatted: "3,999 F CFA", currency: "XOF" },
            price: { value: 7000, formatted: "7,000 €", currency: "EUR" },
            price_off: "43%",
          },
        }),
      ),
    ).toBeNull();
  });
});
