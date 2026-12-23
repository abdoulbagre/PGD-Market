import {
  checkoutApiResponseSchema,
  productPageSchema,
  type ChariowProduct,
} from "./chariow-schemas";
import {
  checkoutInputSchema,
  type CheckoutInput,
} from "./checkout-schemas";

const apiBaseUrl = "https://api.chariow.com/v1";

type ChariowErrorCode =
  | "configuration"
  | "network"
  | "invalid_response"
  | "rate_limit"
  | "upstream"
  | "unavailable"
  | "unsupported";

export class ChariowError extends Error {
  constructor(
    readonly code: ChariowErrorCode,
    readonly upstreamStatus?: number,
  ) {
    super(code);
    this.name = "ChariowError";
  }
}

export interface ProductPage {
  products: ChariowProduct[];
  nextCursor: string | null;
}

export function isValidChariowProductId(productId: unknown): productId is string {
  return (
    typeof productId === "string" &&
    checkoutInputSchema.shape.productId.safeParse(productId).success &&
    !/\s/.test(productId) &&
    !/[\u0000-\u001F\u007F-\u009F]/.test(productId)
  );
}

export function isEligibleCatalogProduct(product: ChariowProduct): boolean {
  return (
    product.status === "published" &&
    product.category.value === "education_and_learning" &&
    product.type === "downloadable"
  );
}

export type CheckoutAction =
  | { status: "redirect"; checkoutUrl: string }
  | { status: "completed"; message: string }
  | { status: "already_purchased"; message: string };

function getApiKey(): string {
  const key =
    import.meta.env.CHARIOW_API_KEY || process.env.CHARIOW_API_KEY;
  if (!key) {
    throw new ChariowError("configuration");
  }
  return key;
}

async function requestChariow<T>(
  path: string,
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
  init?: RequestInit,
): Promise<T> {
  const apiKey = getApiKey();
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...init?.headers,
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ChariowError("network");
  }

  if (!response.ok) {
    throw new ChariowError(
      response.status === 429 ? "rate_limit" : "upstream",
      response.status,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ChariowError("invalid_response");
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ChariowError("invalid_response");
  }

  return parsed.data;
}

function productListUrl(options: {
  cursor?: string;
  search?: string;
}): string {
  const params = new URLSearchParams({
    category: "education_and_learning",
    type: "downloadable",
    per_page: "24",
  });

  if (options.cursor) {
    params.set("cursor", options.cursor);
  }
  if (options.search) {
    params.set("search", options.search);
  }

  return `/products?${params.toString()}`;
}

export async function getBookPage(cursor?: string): Promise<ProductPage> {
  const response = await requestChariow(
    productListUrl(cursor ? { cursor } : {}),
    productPageSchema,
  );

  return {
    products: response.data.filter(isEligibleCatalogProduct),
    nextCursor: response.pagination.next_cursor,
  };
}

export async function getCatalogProductById(
  productId: string,
): Promise<ChariowProduct | null> {
  if (!isValidChariowProductId(productId)) {
    return null;
  }

  const response = await requestChariow(
    productListUrl({ search: productId }),
    productPageSchema,
  );
  return (
    response.data.find(
      (product) =>
        product.id === productId && isEligibleCatalogProduct(product),
    ) ?? null
  );
}

function isAvailable(product: ChariowProduct): boolean {
  return product.quantity === null || product.quantity.remaining.value > 0;
}

async function getPublishedBook(productId: string): Promise<ChariowProduct> {
  const product = await getCatalogProductById(productId);

  if (!product) {
    throw new ChariowError("unavailable");
  }
  if (!isAvailable(product)) {
    throw new ChariowError("unavailable");
  }
  if (product.pricing.type === "what_you_want" || product.has_variant_pricing) {
    throw new ChariowError("unsupported");
  }

  return product;
}

export async function createCheckout(input: CheckoutInput): Promise<CheckoutAction> {
  const checkout = checkoutInputSchema.parse(input);
  const product = await getPublishedBook(checkout.productId);

  const response = await requestChariow(
    "/checkout",
    checkoutApiResponseSchema,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: product.id,
        email: checkout.email,
        first_name: checkout.firstName,
        last_name: checkout.lastName,
        phone: {
          number: checkout.phoneNumber,
          country_code: checkout.phoneCountryCode.toUpperCase(),
        },
      }),
    },
  );

  const { step, payment } = response.data;
  if (step === "payment") {
    if (!payment.checkout_url) {
      throw new ChariowError("invalid_response");
    }
    return { status: "redirect", checkoutUrl: payment.checkout_url };
  }
  if (step === "already_purchased") {
    return {
      status: "already_purchased",
      message: "Vous avez déjà accès à ce livre.",
    };
  }

  return {
    status: "completed",
    message: "Votre demande a bien été prise en compte.",
  };
}

export function getPublicError(error: ChariowError): {
  status: number;
  message: string;
} {
  if (error.code === "configuration") {
    return {
      status: 503,
      message:
        "La librairie est momentanément indisponible. Réessayez dans un instant.",
    };
  }
  if (error.code === "rate_limit") {
    return {
      status: 429,
      message: "La librairie est très sollicitée. Réessayez dans un instant.",
    };
  }
  if (error.code === "unavailable") {
    return {
      status: 409,
      message: "Ce livre n’est pas disponible à l’achat pour le moment.",
    };
  }
  if (error.code === "unsupported") {
    return {
      status: 422,
      message: "Ce tarif n’est pas disponible via notre parcours d’achat.",
    };
  }
  if (error.upstreamStatus === 401 || error.upstreamStatus === 403) {
    return {
      status: 502,
      message: "La librairie est momentanément indisponible. Réessayez dans un instant.",
    };
  }

  return {
    status: 502,
    message: "Les informations de la librairie sont momentanément indisponibles.",
  };
}
