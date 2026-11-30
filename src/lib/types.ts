export type Category = { _id: string; name: string; slug: string; description: string };
export type Product = {
  _id: string; sku: string; name: string; slug: string; description: string;
  categoryId: string; categoryName: string; price: number; currency: string;
  stock: number; status: "active" | "discontinued"; certifications: string[];
  requiresCertification: boolean; specifications: Record<string, string>;
  imageUrl?: string;
};
export type CartLine = { productId: string; sku: string; name: string; unitPrice: number; quantity: number; stock: number; status: Product["status"]; image?: string };
export type Cart = { _id: string; items: CartLine[]; updatedAt: string };
