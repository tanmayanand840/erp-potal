import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, request } from '../services/api';
import type { Page, Product } from '../types';
import { Status } from './Dashboard';
export function Products() {
  const [s, setS] = useState(''),
    [open, setOpen] = useState(false),
    qc = useQueryClient();
  const q = useQuery({
      queryKey: ['products', s],
      queryFn: () => request<Page<Product>>(`/products?search=${s}`),
    }),
    m = useMutation({
      mutationFn: (x: Record<string, unknown>) => api.post('/products', x),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ['products'] });
        setOpen(false);
      },
    });
  return (
    <>
      <div className="mb-5 flex justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <button className="btn" onClick={() => setOpen(!open)}>
          Add product
        </button>
      </div>
      {open && <ProductForm save={m.mutate} />}
      <input
        className="mb-4 max-w-md"
        placeholder="Search products, SKU or category"
        value={s}
        onChange={(e) => setS(e.target.value)}
      />
      <ProductTable products={q.data?.data || []} />
    </>
  );
}
export function ProductTable({ products }: { products: Product[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Warehouse</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.sku}</td>
              <td>{p.category}</td>
              <td>INR {p.unitPrice}</td>
              <td>
                {p.currentStock} / {p.minimumStock}
              </td>
              <td>{p.warehouse}</td>
              <td>
                <Status value={p.currentStock <= p.minimumStock ? 'LOW_STOCK' : 'IN_STOCK'} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!products.length && <p className="p-4 text-sm text-slate-500">No products found.</p>}
    </div>
  );
}
function ProductForm({ save }: { save: (x: Record<string, unknown>) => void }) {
  const [f, setF] = useState<Record<string, string>>({
    name: '',
    sku: '',
    category: 'Electronics',
    unitPrice: '0',
    currentStock: '0',
    minimumStock: '0',
    warehouse: 'Bengaluru',
  });
  return (
    <form
      className="card mb-4 grid gap-3 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          ...f,
          unitPrice: +f.unitPrice,
          currentStock: +f.currentStock,
          minimumStock: +f.minimumStock,
        });
      }}
    >
      {Object.entries(f).map(([k, v]) => (
        <label className="label" key={k}>
          {k.replace(/([A-Z])/g, ' $1')}
          <input
            required
            value={v}
            type={['unitPrice', 'currentStock', 'minimumStock'].includes(k) ? 'number' : 'text'}
            min="0"
            onChange={(e) => setF({ ...f, [k]: e.target.value })}
          />
        </label>
      ))}
      <button className="btn md:col-span-2">Save product</button>
    </form>
  );
}
