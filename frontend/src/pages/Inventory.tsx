import { useQuery } from '@tanstack/react-query';
import { request } from '../services/api';
import type { Product } from '../types';
import { ProductTable } from './Products';
export function Inventory() {
  const q = useQuery({ queryKey: ['inventory'], queryFn: () => request<Product[]>('/inventory') });
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Inventory</h1>
      <ProductTable products={q.data || []} />
    </>
  );
}
export function Movements() {
  const q = useQuery({
    queryKey: ['movements'],
    queryFn: () => request<any>('/inventory/movements'),
  });
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Stock movement history</h1>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Type</th>
              <th>Quantity</th>
              <th>Reason</th>
              <th>Created by</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.data.map((m: any) => (
              <tr key={m.id}>
                <td>
                  {m.product.name}
                  <span className="ml-2 text-xs text-slate-500">{m.product.sku}</span>
                </td>
                <td className={m.type === 'IN' ? 'text-emerald-600' : 'text-red-600'}>{m.type}</td>
                <td>{m.quantity}</td>
                <td>{m.reason}</td>
                <td>{m.createdBy.name}</td>
                <td>{new Date(m.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
