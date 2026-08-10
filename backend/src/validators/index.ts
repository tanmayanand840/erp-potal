import { z } from 'zod';
export const id = z.string().cuid();
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8) });
export const customerSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(8),
  email: z.string().email().optional().or(z.literal('')),
  businessName: z.string().min(2),
  gstNumber: z.string().optional(),
  customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
  address: z.string().min(5),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']).optional(),
  followUpDate: z.coerce.date().optional(),
  notes: z.string().max(2000).optional(),
});
export const productSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2).max(60),
  category: z.string().min(2),
  unitPrice: z.coerce.number().nonnegative(),
  currentStock: z.coerce.number().int().nonnegative(),
  minimumStock: z.coerce.number().int().nonnegative(),
  warehouse: z.string().min(2),
});
export const followupSchema = z.object({
  note: z.string().min(2).max(2000),
  followUpDate: z.coerce.date(),
});
export const challanSchema = z.object({
  customerId: id,
  items: z.array(z.object({ productId: id, quantity: z.number().int().positive() })).min(1),
});
