export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  vehicleNumber: string;
  licenseNumber: string;
  isActive: boolean;
}

export interface DeliveryOrder {
  id: number;
  totalAmount: string;
  shippingAddress: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  customerName: string;
  customerPhone: string | null;
}
