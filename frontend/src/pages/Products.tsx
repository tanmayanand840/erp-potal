import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Package, X, Pencil, Check } from 'lucide-react';
import { api, request } from '../services/api';
import type { Page, Product } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeleton';

/* ── Products page ── */
export function Products() {
  const [search, setSearch]       = useState('');
  const [showForm, setShowForm]   = useState(false);
  const [editId, setEditId]       = useState<string | null>(null);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['products', search],
    queryFn: () => request<Page<Product>>(`/products?search=${encodeURIComponent(search)}`),
  });

  const create = useMutation({
    mutationFn: (x: Record<string, unknown>) => api.post('/products', x),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['products'] }); setShowForm(false); },
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      api.put(`/products/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['products'] }); setEditId(null); },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description="Manage your product catalogue and pricing"
        action={
          <button className="btn" onClick={() => setShowForm((v) => !v)}>
            <Plus size={15} /> Add Product
          </button>
        }
      />

      {showForm && (
        <ProductForm
          onSave={(x) => create.mutate(x)}
          busy={create.isPending}
          onClose={() => setShowForm(false)}
          error={create.isError ? 'Failed to save. Check for duplicate SKU.' : ''}
        />
      )}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="pl-9"
          placeholder="Search product, SKU or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Table */}
      {q.isLoading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : (
        <div className="card-flush overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Stock</th>
                  <th>Warehouse</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {q.data?.data.map((p) =>
                  editId === p.id ? (
                    <ProductEditRow
                      key={p.id}
                      product={p}
                      onSave={(data) => update.mutate({ id: p.id, data })}
                      onCancel={() => setEditId(null)}
                      busy={update.isPending}
                    />
                  ) : (
                    <tr key={p.id}>
                      <td className="font-medium text-slate-800">{p.name}</td>
                      <td><span className="font-mono text-xs text-slate-500">{p.sku}</span></td>
                      <td>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {p.category}
                        </span>
                      </td>
                      <td className="text-right tabular-nums">₹{Number(p.unitPrice).toLocaleString('en-IN')}</td>
                      <td className="text-right tabular-nums">
                        <span className={p.currentStock <= p.minimumStock ? 'font-semibold text-red-600' : ''}>
                          {p.currentStock}
                        </span>
                        <span className="text-slate-400"> / {p.minimumStock}</span>
                      </td>
                      <td className="text-slate-600">{p.warehouse}</td>
                      <td>
                        <StatusBadge value={p.currentStock <= p.minimumStock ? 'LOW_STOCK' : 'IN_STOCK'} />
                      </td>
                      <td className="text-right">
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => setEditId(p.id)}
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {!q.data?.data.length && (
            <EmptyState
              icon={Package}
              title={search ? 'No products match your search' : 'No products yet'}
              description={search ? 'Try a different name or SKU.' : 'Add your first product to start managing inventory.'}
              action={
                !search && (
                  <button className="btn" onClick={() => setShowForm(true)}>
                    <Plus size={14} /> Add Product
                  </button>
                )
              }
            />
          )}

          {(q.data?.total ?? 0) > 0 && (
            <div className="border-t border-slate-50 px-4 py-3">
              <p className="text-xs text-slate-400">
                Showing {q.data!.data.length} of {q.data!.total} products
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Inline edit row ── */
function ProductEditRow({
  product, onSave, onCancel, busy,
}: {
  product: Product;
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [f, setF] = useState({
    name: product.name,
    category: product.category,
    unitPrice: String(product.unitPrice),
    currentStock: String(product.currentStock),
    minimumStock: String(product.minimumStock),
    warehouse: product.warehouse,
  });
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  return (
    <tr className="bg-indigo-50/40">
      <td><input value={f.name} onChange={(e) => set('name', e.target.value)} className="!py-1 !text-xs" /></td>
      <td><span className="font-mono text-xs text-slate-400">{product.sku}</span></td>
      <td><input value={f.category} onChange={(e) => set('category', e.target.value)} className="!py-1 !text-xs" /></td>
      <td><input type="number" value={f.unitPrice} onChange={(e) => set('unitPrice', e.target.value)} className="!py-1 !text-xs text-right" /></td>
      <td>
        <div className="flex gap-1">
          <input type="number" value={f.currentStock} onChange={(e) => set('currentStock', e.target.value)} className="!py-1 !text-xs w-16 text-right" />
          <input type="number" value={f.minimumStock} onChange={(e) => set('minimumStock', e.target.value)} className="!py-1 !text-xs w-16 text-right" />
        </div>
      </td>
      <td><input value={f.warehouse} onChange={(e) => set('warehouse', e.target.value)} className="!py-1 !text-xs" /></td>
      <td />
      <td className="text-right">
        <div className="flex justify-end gap-1">
          <button
            className="btn btn-sm"
            disabled={busy}
            onClick={() => onSave({
              ...f,
              unitPrice: +f.unitPrice,
              currentStock: +f.currentStock,
              minimumStock: +f.minimumStock,
            })}
          >
            <Check size={12} />
          </button>
          <button className="btn-secondary btn-sm" onClick={onCancel}>
            <X size={12} />
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ── Add product form (also used in Inventory page) ── */
export function ProductTable({ products }: { products: Product[] }) {
  return (
    <div className="card-flush overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th className="text-right">Price</th>
              <th className="text-right">Stock / Min</th>
              <th>Warehouse</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td className="font-medium text-slate-800">{p.name}</td>
                <td><span className="font-mono text-xs text-slate-500">{p.sku}</span></td>
                <td>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{p.category}</span>
                </td>
                <td className="text-right tabular-nums">₹{Number(p.unitPrice).toLocaleString('en-IN')}</td>
                <td className="text-right tabular-nums">
                  <span className={p.currentStock <= p.minimumStock ? 'font-semibold text-red-600' : ''}>
                    {p.currentStock}
                  </span>
                  <span className="text-slate-400"> / {p.minimumStock}</span>
                </td>
                <td className="text-slate-600">{p.warehouse}</td>
                <td>
                  <StatusBadge value={p.currentStock <= p.minimumStock ? 'LOW_STOCK' : 'IN_STOCK'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!products.length && (
          <EmptyState icon={Package} title="No products found" description="Add your first product to get started." />
        )}
      </div>
    </div>
  );
}

function ProductForm({
  onSave, busy, onClose, error,
}: {
  onSave: (x: Record<string, unknown>) => void;
  busy: boolean;
  onClose: () => void;
  error: string;
}) {
  const [f, setF] = useState<Record<string, string>>({
    name: '', sku: '', category: 'Electronics',
    unitPrice: '0', currentStock: '0', minimumStock: '0',
    warehouse: 'Bengaluru',
  });
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">New Product</h2>
        <button onClick={onClose} className="btn-ghost btn-sm"><X size={14} /> Close</button>
      </div>
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...f, unitPrice: +f.unitPrice, currentStock: +f.currentStock, minimumStock: +f.minimumStock });
        }}
      >
        <div className="input-group">
          <label className="label">Product name <span className="text-red-400">*</span></label>
          <input required value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Wireless Mouse Pro" />
        </div>
        <div className="input-group">
          <label className="label">SKU <span className="text-red-400">*</span></label>
          <input required value={f.sku} onChange={(e) => set('sku', e.target.value)} placeholder="e.g. WM-PRO-001" className="font-mono" />
        </div>
        <div className="input-group">
          <label className="label">Category <span className="text-red-400">*</span></label>
          <input required value={f.category} onChange={(e) => set('category', e.target.value)} />
        </div>
        <div className="input-group">
          <label className="label">Unit price (₹) <span className="text-red-400">*</span></label>
          <input required type="number" min="0" step="0.01" value={f.unitPrice} onChange={(e) => set('unitPrice', e.target.value)} />
        </div>
        <div className="input-group">
          <label className="label">Current stock <span className="text-red-400">*</span></label>
          <input required type="number" min="0" value={f.currentStock} onChange={(e) => set('currentStock', e.target.value)} />
        </div>
        <div className="input-group">
          <label className="label">Minimum stock <span className="text-red-400">*</span></label>
          <input required type="number" min="0" value={f.minimumStock} onChange={(e) => set('minimumStock', e.target.value)} />
        </div>
        <div className="input-group sm:col-span-2">
          <label className="label">Warehouse <span className="text-red-400">*</span></label>
          <input required value={f.warehouse} onChange={(e) => set('warehouse', e.target.value)} placeholder="e.g. Bengaluru - Main" />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save Product'}</button>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
