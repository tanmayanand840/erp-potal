import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, request } from '../services/api';
import type { Challan, Customer, Page, Product } from '../types';
import { Status } from './Dashboard';
export function Challans() {
  const q = useQuery({
    queryKey: ['challans'],
    queryFn: () => request<Page<Challan>>('/challans'),
  });
  return (
    <>
      <div className="mb-5 flex justify-between">
        <h1 className="text-2xl font-bold">Sales challans</h1>
        <Link className="btn" to="/challans/create">
          Create challan
        </Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Number</th>
              <th>Customer</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Created by</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {q.data?.data.map((c) => (
              <tr key={c.id}>
                <td>{c.challanNumber}</td>
                <td>{c.customer.businessName}</td>
                <td>{c.totalQuantity}</td>
                <td>
                  <Status value={c.status} />
                </td>
                <td>{c.createdBy.name}</td>
                <td>
                  <Link className="text-indigo-600" to={`/challans/${c.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function CreateChallan() {
  const nav = useNavigate(),
    qc = useQueryClient(),
    [customerId, setC] = useState(''),
    [productId, setP] = useState(''),
    [qty, setQ] = useState(1),
    [items, setItems] = useState<{ productId: string; quantity: number }[]>([]),
    [err, setErr] = useState('');
  const cs = useQuery({
      queryKey: ['customers'],
      queryFn: () => request<Page<Customer>>('/customers?limit=100'),
    }),
    ps = useQuery({
      queryKey: ['products'],
      queryFn: () => request<Page<Product>>('/products?limit=100'),
    });
  const m = useMutation({
    mutationFn: () => api.post('/challans', { customerId, items }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['challans'] });
      nav(`/challans/${r.data.data.id}`);
    },
    onError: () => setErr('Unable to create challan. Check customer and items.'),
  });
  const products = ps.data?.data || [];
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">Create challan</h1>
      {err && <p className="mb-3 text-red-600">{err}</p>}
      <div className="card space-y-4">
        <label className="label">
          Customer
          <select value={customerId} onChange={(e) => setC(e.target.value)}>
            <option value="">Select customer</option>
            {cs.data?.data.map((c) => (
              <option value={c.id} key={c.id}>
                {c.businessName}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-[1fr_100px_auto] gap-2">
          <select value={productId} onChange={(e) => setP(e.target.value)}>
            <option value="">Select product</option>
            {products.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name} — {p.sku}
              </option>
            ))}
          </select>
          <input type="number" min="1" value={qty} onChange={(e) => setQ(+e.target.value)} />
          <button
            className="btn-secondary btn-sm"
            onClick={() =>
              productId &&
              !items.some((i) => i.productId === productId) &&
              setItems([...items, { productId, quantity: qty }])
            }
          >
            Add
          </button>
        </div>
        <table className="table">
          <tbody>
            {items.map((i) => {
              const p = products.find((x) => x.id === i.productId)!;
              return (
                <tr key={i.productId}>
                  <td>{p?.name}</td>
                  <td>{p?.sku}</td>
                  <td>₹{p?.unitPrice}</td>
                  <td>{i.quantity}</td>
                  <td>₹{Number(p?.unitPrice || 0) * i.quantity}</td>
                  <td>
                    <button
                      className="btn-danger btn-sm"
                      onClick={() => setItems(items.filter((x) => x.productId !== i.productId))}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button
          disabled={!customerId || !items.length || m.isPending}
          className="btn"
          onClick={() => m.mutate()}
        >
          {m.isPending ? 'Saving…' : 'Save draft'}
        </button>
      </div>
    </div>
  );
}
