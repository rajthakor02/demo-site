import { z } from "zod";

export const productInput = z.object({
  sku: z.string().trim().min(2).max(40), name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(3000), categoryId: z.string().min(1),
  categoryName: z.string().trim().min(2), price: z.number().nonnegative().finite(),
  currency: z.string().length(3).default("USD"), stock: z.number().int().min(0).max(100000),
  status: z.enum(["active", "discontinued"]).default("active"),
  certifications: z.array(z.string().trim().min(1)).default([]),
  requiresCertification: z.boolean().default(false), specifications: z.record(z.string()).default({}),
  imageUrl: z.string().regex(/^\/uploads\/[a-z0-9-]+\.(?:jpg|png|webp)$/i).or(z.literal("")).default("")
});
export const cartInput = z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) });
export const checkoutInput = z.object({
  email: z.string().trim().email().max(254), firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80), phone: z.string().trim().min(7).max(30),
  address1: z.string().trim().min(3).max(120), address2: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2).max(80), region: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(16).regex(/^[A-Za-z0-9][A-Za-z0-9 -]{1,14}[A-Za-z0-9]$/),
  country: z.string().trim().min(2).max(56), mockPaymentConfirmed: z.literal(true)
});
