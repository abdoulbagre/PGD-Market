import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChariowError,
  createCheckout,
  getBookPage,
  getCatalogProductById,
  getPublicError,
  isEligibleCatalogProduct,
  isValidChariowProductId,
} from "./chariow";
import { checkoutInputSchema } from "./checkout-schemas";
import { productSchema } from "./chariow-schemas";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: "prd_real_123",
    name: "Un livre",
    slug: null,
    description: "<p>Description du livre</p>",
    type: "downloadable",
    category: { value: "education_and_learning", label: "Education & Learning" },
    status: "published",
    is_free: false,
    pictures: { thumbnail: null, cover: "https://cdn.chariow.com/cover.jpg" },
    pricing: {
      type: "one_time",
      current_price: { value: 12, formatted: "12 €", currency: "EUR" },
    },
    has_variant_pricing: false,
    quantity: null,
    ...overrides,
  };
}

function apiResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function productPage(products: unknown[], nextCursor: string | null = null) {
  return {
    data: products,
    pagination: { next_cursor: nextCursor, has_more_pages: nextCursor !== null },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Chariow storefront integration", () => {
  it.each(["prd_5lj7fz8k", "prd_ln1r0vbr"])(
    "accepts the published product ID %s",
    (productId) => {
      expect(isValidChariowProductId(productId)).toBe(true);
    },
  );

  it.each([
    ["an empty ID", ""],
    ["a whitespace-only ID", "   "],
    ["an ID longer than the existing checkout limit", "x".repeat(121)],
    ["an ID containing whitespace", "prd_invalid id"],
    ["an ID containing a control character", "prd_invalid\u0000id"],
    ["an ID containing a line break", "prd_invalid\nid"],
  ])("rejects %s", (_case, productId) => {
    expect(isValidChariowProductId(productId)).toBe(false);
  });

  it("does not query Chariow for an invalid product ID", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogProductById("prd_invalid\nid")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("preserves useful commercial and detail fields from product responses", () => {
    const parsed = productSchema.parse(
      product({
        pricing: {
          type: "one_time",
          current_price: { value: 3999, formatted: "F CFA 3,999", currency: "XOF" },
          price: { value: 7000, formatted: "F CFA 7,000", currency: "XOF" },
          price_off: "43%",
        },
        access_mode: {
          value: "download",
          label: "Download",
          description: "Provider detail not shown in the storefront",
        },
        rating: {
          total_ratings: { value: 12, formatted: "12", short: "12", short_plus: "12+" },
          thumbs_up_count: 10,
          thumbs_up_percentage: "83%",
        },
        sales_count: { value: 25, formatted: "25", short: "25", short_plus: "25+" },
        on_sale_until: "2026-12-31T23:59:59Z",
      }),
    );

    expect(parsed.pricing.price?.value).toBe(7000);
    expect(parsed.pricing.price_off).toBe("43%");
    expect(parsed.access_mode).toEqual({ value: "download", label: "Download" });
    expect(parsed.rating?.total_ratings.value).toBe(12);
    expect(parsed.sales_count?.value).toBe(25);
    expect(parsed.on_sale_until).toBe("2026-12-31T23:59:59Z");
  });

  it("uses the same published, category, and type rules for eligibility", () => {
    expect(
      isEligibleCatalogProduct(productSchema.parse(product({ quantity: null }))),
    ).toBe(true);
    expect(
      isEligibleCatalogProduct(
        productSchema.parse(product({ quantity: { remaining: { value: 0 } } })),
      ),
    ).toBe(true);
    expect(
      isEligibleCatalogProduct(productSchema.parse(product({ status: "draft" }))),
    ).toBe(false);
    expect(
      isEligibleCatalogProduct(
        productSchema.parse(
          product({ category: { value: "business", label: "Business" } }),
        ),
      ),
    ).toBe(false);
    expect(
      isEligibleCatalogProduct(productSchema.parse(product({ type: "service" }))),
    ).toBe(false);
  });

  it.each([
    ["configuration", undefined],
    ["rate_limit", undefined],
    ["unavailable", undefined],
    ["unsupported", undefined],
    ["upstream", 401],
    ["invalid_response", undefined],
  ] as const)(
    "keeps public %s errors independent from provider branding",
    (code, upstreamStatus) => {
      const error = new ChariowError(code, upstreamStatus);

      expect(getPublicError(error).message).not.toMatch(/chariow/i);
    },
  );

  it("requests the education-download category and keeps only eligible products", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(
        productPage(
          [
            product(),
            product({ id: "prd_draft_456", status: "draft" }),
            product({
              id: "prd_other_category_789",
              category: { value: "business", label: "Business" },
            }),
            product({ id: "prd_other_type_012", type: "service" }),
          ],
          "next-cursor",
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const page = await getBookPage();

    expect(page.products.map(({ id }) => id)).toEqual(["prd_real_123"]);
    expect(page.nextCursor).toBe("next-cursor");
    const requestUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestUrl.origin).toBe("https://api.chariow.com");
    expect(requestUrl.pathname).toBe("/v1/products");
    expect(requestUrl.searchParams.get("category")).toBe("education_and_learning");
    expect(requestUrl.searchParams.get("type")).toBe("downloadable");
  });

  it("rejects malformed Chariow product data before filtering", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(productPage([product({ status: "unpublished" })])),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getBookPage()).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("finds only the exact published catalog product by its Chariow ID", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(
        productPage([
          product({ id: "prd_other_456" }),
          product({ status: "draft" }),
          product({ type: "service" }),
          product({
            category: { value: "business", label: "Business" },
          }),
          product(),
        ]),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await getCatalogProductById("prd_real_123");

    expect(result?.id).toBe("prd_real_123");
    const requestUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestUrl.searchParams.get("search")).toBe("prd_real_123");
    expect(requestUrl.searchParams.get("category")).toBe("education_and_learning");
    expect(requestUrl.searchParams.get("type")).toBe("downloadable");
  });

  it("returns no product for an unknown Chariow ID", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(productPage([product()])),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogProductById("prd_unknown_789")).resolves.toBeNull();
  });

  it.each([
    ["an unpublished product", product({ status: "draft" })],
    [
      "a product from another category",
      product({ category: { value: "business", label: "Business" } }),
    ],
    ["a non-downloadable product", product({ type: "service" })],
  ])("does not return %s as a product page", async (_case, candidate) => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(productPage([candidate])),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogProductById("prd_real_123")).resolves.toBeNull();
  });

  it("sends the exact published Chariow ID and redirects to its hosted checkout", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(apiResponse(productPage([product()])))
      .mockResolvedValueOnce(
        apiResponse({
          data: {
            step: "payment",
            message: null,
            payment: { checkout_url: "https://checkout.chariow.com/session" },
          },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await createCheckout(
      checkoutInputSchema.parse({
        productId: "prd_real_123",
        email: "reader@example.com",
        firstName: "Ada",
        lastName: "Reader",
        phoneNumber: "123456789",
        phoneCountryCode: "ci",
      }),
    );

    expect(result).toEqual({
      status: "redirect",
      checkoutUrl: "https://checkout.chariow.com/session",
    });
    const checkoutCall = fetchMock.mock.calls[1];
    expect(checkoutCall).toBeDefined();
    const requestInit = checkoutCall?.[1];
    expect(requestInit?.method).toBe("POST");
    expect(JSON.parse(String(requestInit?.body))).toEqual({
      product_id: "prd_real_123",
      email: "reader@example.com",
      first_name: "Ada",
      last_name: "Reader",
      phone: { number: "123456789", country_code: "CI" },
    });
  });

  it("does not initiate checkout for a draft product", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(productPage([product({ status: "draft" })])),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createCheckout(
        checkoutInputSchema.parse({
          productId: "prd_real_123",
          email: "reader@example.com",
          firstName: "Ada",
          lastName: "Reader",
          phoneNumber: "123456789",
          phoneCountryCode: "CI",
        }),
      ),
    ).rejects.toMatchObject({ code: "unavailable" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a sold-out product", product({ quantity: { remaining: { value: 0 } } }), "unavailable"],
    [
      "a pay-what-you-want product",
      product({
        pricing: {
          type: "what_you_want",
          current_price: { value: 0, formatted: "0 €", currency: "EUR" },
        },
      }),
      "unsupported",
    ],
    ["a product with price variants", product({ has_variant_pricing: true }), "unsupported"],
  ])("does not initiate checkout for %s", async (_case, candidate, code) => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      apiResponse(productPage([candidate])),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createCheckout(
        checkoutInputSchema.parse({
          productId: "prd_real_123",
          email: "reader@example.com",
          firstName: "Ada",
          lastName: "Reader",
          phoneNumber: "123456789",
          phoneCountryCode: "CI",
        }),
      ),
    ).rejects.toMatchObject({ code });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects non-HTTPS checkout URLs", async () => {
    vi.stubEnv("CHARIOW_API_KEY", "test-key");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(apiResponse(productPage([product()])))
      .mockResolvedValueOnce(
        apiResponse({
          data: {
            step: "payment",
            message: null,
            payment: { checkout_url: "http://untrusted.example/checkout" },
          },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createCheckout(
        checkoutInputSchema.parse({
          productId: "prd_real_123",
          email: "reader@example.com",
          firstName: "Ada",
          lastName: "Reader",
          phoneNumber: "123456789",
          phoneCountryCode: "CI",
        }),
      ),
    ).rejects.toMatchObject({ code: "invalid_response" });
  });
});
