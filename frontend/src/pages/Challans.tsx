import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus, ClipboardList, ChevronRight, X,
  Trash2, ShoppingCart, AlertTriangle, Loader2,
} from 'lucide-react';
import { api, request } from '../services/api';
import type { Challan, Customer, Page, Product } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeleton';

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ───────────────────────────────────── Challans list ── */
export function Challans() {
  const q = useQuery({
    queryKey: ['challans'],
    queryFn: () => request<Page<Challan>>('/challans'),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Challans"
        description="Manage sales orders and track delivery status"
        action={
          <Link to="/challans/create" className="btn">
            <Plus size={15} /> Create Challan
          </Link>
        }
      />

      {q.isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : (
        <div className="card-flush overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Challan</th>
                  <th>Customer</th>
                  <th className="text-right">Items / Qty</th>
                  <th>Status</th>
                  <th>Created by</th>
                  <th>Date</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {q.data?.data.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {c.challanNumber}
                      </span>
                    </td>
                    <td className="max-w-[160px] truncate font-medium text-slate-800">
                      {c.customer.businessName}
                    </td>
                    <td className="text-right tabular-nums text-slate-600">
                      {c.totalQuantity} units
                    </td>
                    <td><StatusBadge value={c.status} /></td>
                    <td className="text-slate-500">{c.createdBy.name}</td>
                    <td className="text-xs text-slate-400 whitespace-nowrap">{fmt(c.createdAt)}</td>
                    <td className="text-right">
                      <Link
                        to={`/challans/${c.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        View <ChevronRight size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!q.data?.data.length && (
            <EmptyState
              icon={ClipboardList}
              title="No challans yet"
              description="Create your first sales challan to start tracking orders."
              action={
                <Link to="/challans/create" className="btn">
                  <Plus size={14} /> Create Challan
                </Link>
              }
            />
          )}

          {(q.data?.total ?? 0) > 0 && (
            <div className="border-t border-slate-50 px-4 py-3">
              <p className="text-xs text-slate-400">
                Showing {q.data!.data.length} of {q.data!.total} challans
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────────────── Create Challan ── */
export function CreateChallan() {
  const nav = useNavigate();
  const qc  = useQueryClient();

  const [customerId, setC]  = useState('');
  const [productId, setP]   = useState('');
  const [qty, setQ]         = useState(1);
  const [items, setItems]   = useState<{ productId: string; quantity: number }[]>([]);
  const [err, setErr]       = useState('');

  const cs = useQuery({
    queryKey: ['customers'],
    queryFn: () => request<Page<Customer>>('/customers?limit=100'),
  });

  const ps = useQuery({
    queryKey: ['products'],
    queryFn: () => request<Page<Product>>('/products?limit=100'),
  });

  const m = useMutation({
    mutationFn: () => api.post('/challans', { customerId, items }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['challans'] });
      nav(`/challans/${r.data.data.id}`);
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.message ?? 'Unable to create challan.';
      setErr(msg);
    },
  });

  const products = ps.data?.data ?? [];
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalVal = items.reduce((s, i) => {
    const p = products.find((x) => x.id === i.productId);
    return s + (p ? Number(p.unitPrice) * i.quantity : 0);
  }, 0);

  function addItem() {
    if (!productId) return;
    if (items.some((i) => i.productId === productId)) return;
    setItems([...items, { productId, quantity: qty }]);
    setP('');
    setQ(1);
  }

  function updateQty(pid: string, val: number) {
    setItems(items.map((i) => i.productId === pid ? { ...i, quantity: val } : i));
  }

  function removeItem(pid: string) {
    setItems(items.filter((i) => i.productId !== pid));
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/challans" className="btn-ghost btn-sm">
          <ChevronRight size={14} className="rotate-180" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Create Challan</h1>
          <p className="mt-0.5 text-sm text-slate-500">Select a customer, add products, then save as draft</p>
        </div>
      </div>

      {err && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
          <span>{err}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Left: form */}
        <div className="space-y-4">
          {/* Step 1: Customer */}
          <div className="card">
            <p className="section-title mb-3">Step 1 — Customer</p>
            <div className="input-group">
              <label className="label">Select customer <span className="text-red-400">*</span></label>
              <select value={customerId} onChange={(e) => setC(e.target.value)}>
                <option value="">Choose a customer…</option>
                {cs.data?.data.map((c) => (
                  <option value={c.id} key={c.id}>{c.businessName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Add products */}
          <div className="card">
            <p className="section-title mb-3">Step 2 — Add Products</p>
            <div className="flex items-end gap-2">
              <div className="input-group flex-1">
                <label className="label">Product</label>
                <select value={productId} onChange={(e) => setP(e.target.value)}>
                  <option value="">Choose a product…</option>
                  {products.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={items.some((i) => i.productId === p.id)}
                    >
                      {p.name} — {p.sku} (stock: {p.currentStock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group w-24">
                <label className="label">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQ(Math.max(1, +e.target.value))}
                  className="text-center"
                />
              </div>
              <button
                type="button"
                className="btn mb-[1px]"
                onClick={addItem}
                disabled={!productId || items.some((i) => i.productId === productId)}
              >
                <Plus size={14} /> Add
              </button>
            </div>

            {/* Items table */}
            {items.length > 0 && (
              <div className="mt-4 overflow-hidden rounded-lg border border-slate-100">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th className="text-right">Unit Price</th>
                      <th className="text-right">Qty</th>
                      <th className="text-right">Subtotal</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const p = products.find((x) => x.id === item.productId);
                      const lowStock = p && item.quantity > p.currentStock;
                      return (
                        <tr key={item.productId} className={lowStock ? 'bg-red-50/50' : ''}>
                          <td>
                            <div>
                              <p className="font-medium text-slate-800">{p?.name}</p>
                              {lowStock && (
                                <p className="flex items-center gap-1 text-xs text-red-600">
                                  <AlertTriangle size={11} />
                                  Only {p?.currentStock} in stock
                                </p>
                              )}
                            </div>
                          </td>
                          <td><span className="font-mono text-xs text-slate-400">{p?.sku}</span></td>
                          <td className="text-right tabular-nums">₹{Number(p?.unitPrice).toLocaleString('en-IN')}</td>
                          <td className="text-right">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateQty(item.productId, Math.max(1, +e.target.value))}
                              className="w-16 text-center !py-1 !text-xs"
                            />
                          </td>
                          <td className="text-right tabular-nums font-semibold">
                            ₹{(Number(p?.unitPrice ?? 0) * item.quantity).toLocaleString('en-IN')}
                          </td>
                          <td className="text-right">
                            <button
                              className="btn-ghost btn-sm text-red-500 hover:bg-red-50 hover:text-red-700"
                              onClick={() => removeItem(item.productId)}
                              aria-label="Remove item"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {items.length === 0 && (
              <div className="mt-4 flex flex-col items-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
                <ShoppingCart size={20} className="mb-2 text-slate-300" />
                <p className="text-sm text-slate-400">No items added yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: summary */}
        <div className="space-y-4">
          <div className="card sticky top-24 space-y-4">
            <p className="section-title">Order Summary</p>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer</span>
                <span className="font-medium text-slate-800 text-right max-w-[160px] truncate">
                  {cs.data?.data.find((c) => c.id === customerId)?.businessName ?? '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Items</span>
                <span className="font-medium text-slate-800">{items.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total quantity</span>
                <span className="font-medium text-slate-800">{totalQty} units</span>
              </div>
              <div className="divider" />
              <div className="flex justify-between text-base">
                <span className="font-semibold text-slate-700">Total value</span>
                <span className="font-semibold text-slate-900">₹{totalVal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Challan will be saved as <strong>DRAFT</strong>. Stock is only deducted after confirmation.
            </div>

            <button
              className="btn w-full"
              disabled={!customerId || !items.length || m.isPending}
              onClick={() => { setErr(''); m.mutate(); }}
            >
              {m.isPending
                ? <><Loader2 size={14} className="animate-spin" />Saving…</>
                : <><ClipboardList size={14} />Save as Draft</>}
            </button>
            <Link to="/challans" className="btn-secondary block w-full text-center">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
