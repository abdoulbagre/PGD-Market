import { z } from "zod";

const secureUrlSchema = z.url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
});

export const checkoutInputSchema = z.object({
  productId: z.string().min(1).max(120),
  email: z.email().max(255),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  phoneNumber: z.string().regex(/^[0-9]+$/),
  phoneCountryCode: z.string().regex(/^[a-zA-Z]{2}$/),
});

export const checkoutActionResponseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("redirect"),
    checkoutUrl: secureUrlSchema,
  }),
  z.object({
    status: z.literal("completed"),
    message: z.string(),
  }),
  z.object({
    status: z.literal("already_purchased"),
    message: z.string(),
  }),
  z.object({
    status: z.literal("error"),
    error: z.string(),
  }),
]);

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
export type CheckoutActionResponse = z.infer<
  typeof checkoutActionResponseSchema
>;
