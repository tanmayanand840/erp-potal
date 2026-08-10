export type Role = 'ADMIN' | 'SALES' | 'WAREHOUSE' | 'ACCOUNTS';
export type User = { id: string; name: string; email: string; role: Role };
export type Customer = {
  id: string;
  name: string;
  businessName: string;
  mobile: string;
  email?: string;
  status: string;
  customerType: string;
  address: string;
  notes?: string;
};
export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: string | number;
  currentStock: number;
  minimumStock: number;
  warehouse: string;
};
export type Challan = {
  id: string;
  challanNumber: string;
  totalQuantity: number;
  status: string;
  customer: { businessName: string };
  createdBy: { name: string };
  createdAt: string;
};
export type Page<T> = { data: T[]; page: number; total: number; totalPages: number };
