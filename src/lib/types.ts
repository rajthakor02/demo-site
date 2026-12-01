export type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  parentCategory?: string;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
  subcategories?: Category[];
  productCount?: number;
};

export type ProductStatus = "active" | "draft" | "discontinued";

export type Product = {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  currency: string;
  categoryIds?: string[];
  subcategoryIds?: string[];
  stock: number;
  status: ProductStatus;
  certifications: string[];
  requiresCertification: boolean;
  specifications: Record<string, string>;
  imageUrl?: string;
  images?: string[];
};

export type CartLine = {
  productId: string;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  status: Product["status"];
  image?: string;
};

export type Cart = { _id: string; items: CartLine[]; updatedAt: string };
