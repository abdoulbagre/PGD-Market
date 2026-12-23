import { z } from "zod";

const secureUrlSchema = z.url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
});

const amountSchema = z.object({
  value: z.number(),
  formatted: z.string(),
  currency: z.string(),
});

const referencePriceSchema = z.object({
  value: z.number().nullable(),
  formatted: z.string().nullable(),
  currency: z.string(),
});

const countSchema = z.object({
  value: z.number().nonnegative(),
  formatted: z.string(),
  short: z.string().optional(),
  short_plus: z.string().optional(),
});

export const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1).nullable(),
  description: z.string().nullable(),
  type: z.enum(["downloadable", "service", "course", "license", "bundle", "coaching"]),
  category: z.object({
    value: z.string(),
    label: z.string(),
  }),
  status: z.enum(["published", "draft", "suspended"]),
  is_free: z.boolean(),
  pictures: z.object({
    thumbnail: secureUrlSchema.nullable(),
    cover: secureUrlSchema.nullable(),
  }),
  pricing: z.object({
    type: z.enum(["free", "one_time", "what_you_want"]),
    current_price: amountSchema,
    price: referencePriceSchema.nullable().optional(),
    price_off: z.string().nullable().optional(),
  }),
  access_mode: z
    .object({
      value: z.string(),
      label: z.string(),
    })
    .nullable()
    .optional(),
  rating: z
    .object({
      total_ratings: countSchema,
      thumbs_up_count: z.number().int().nonnegative(),
      thumbs_up_percentage: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  sales_count: countSchema.nullable().optional(),
  on_sale_until: z.string().nullable().optional(),
  has_variant_pricing: z.boolean(),
  quantity: z
    .object({
      remaining: z.object({
        value: z.number().int().nonnegative(),
      }),
    })
    .loose()
    .nullable(),
});

export const productPageSchema = z.object({
  data: z.array(productSchema),
  pagination: z.object({
    next_cursor: z.string().nullable(),
    has_more_pages: z.boolean(),
  }),
});

export const productsRouteResponseSchema = z.object({
  products: z.array(productSchema),
  nextCursor: z.string().nullable(),
});

export const checkoutApiResponseSchema = z.object({
  data: z.object({
    step: z.enum(["payment", "completed", "already_purchased"]),
    message: z.string().nullable(),
    payment: z.object({
      checkout_url: secureUrlSchema.nullable(),
    }),
  }),
});

export type ChariowProduct = z.infer<typeof productSchema>;
