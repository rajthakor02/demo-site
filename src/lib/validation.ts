import { z } from "zod";

const uploadPathSchema = z.string().regex(/^\/(?:uploads|demo)\/[a-z0-9-]+\.(?:jpg|png|webp)$/i);

export const productInput = z.object({
  sku: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(3000),
  categoryId: z.string().min(1),
  categoryIds: z
    .array(z.string().trim().min(1))
    .default([])
    .refine(values => new Set(values).size === values.length, "Choose each category only once."),
  subcategoryIds: z
    .array(z.string().trim().min(1))
    .default([])
    .refine(values => new Set(values).size === values.length, "Choose each subcategory only once."),
  categoryName: z.string().trim().min(2),
  price: z.number().nonnegative().finite(),
  currency: z.string().length(3).default("INR"),
  stock: z.number().int().min(0).max(100000),
  status: z.enum(["active", "draft", "discontinued"]).default("active"),
  certifications: z.array(z.string().trim().min(1)).default([]),
  requiresCertification: z.boolean().default(false),
  specifications: z.record(z.string()).default({}),
  imageUrl: uploadPathSchema.or(z.literal("")).default(""),
  images: z.array(uploadPathSchema).max(8).default([]),
});

export const categoryInput = z
  .object({
    name: z.string().trim().min(2).max(100),
    slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string().trim().max(1000).default(""),
    image: uploadPathSchema.or(z.literal("")).default(""),
    parentCategory: z.string().trim().optional().default(""),
    isActive: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(100000).default(0),
  })
  .strict();

export const cartInput = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
});

export const checkoutInput = z.object({
  email: z.string().trim().email().max(254),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(7).max(30),
  address1: z.string().trim().min(3).max(120),
  address2: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2).max(80),
  region: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(16).regex(/^[A-Za-z0-9][A-Za-z0-9 -]{1,14}[A-Za-z0-9]$/),
  country: z.string().trim().min(2).max(56),
  mockPaymentConfirmed: z.literal(true),
});
