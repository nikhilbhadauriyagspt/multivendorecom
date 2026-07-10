// Type definitions for Mobile Application

export interface Category {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  parentId: number | null;
  parentName: string | null;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string;
  price: string;
  comparePrice: string | null;
  sku: string;
  stock: number;
  images: string[];
  categoryId: number;
  categoryName: string;
  brandName: string;
  vendorName: string;
  vendorId?: number | null;
  offerText: string | null;
  isFlashSale: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  createdAt: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string | null;
}

export interface SavedAddress {
  id: number;
  userId: number;
  title: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
}

export interface CartItem {
  productId: number;
  name: string;
  image: string;
  variantSize: string;
  price: number;
  quantity: number;
  vendorName: string;
  vendorId: number | null;
}

export interface Order {
  id: number;
  totalAmount: string;
  shippingAddress: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  items: {
    id: number;
    productId: number;
    quantity: number;
    price: string;
    productName: string;
    productImage: string;
    productSlug: string;
  }[];
}
