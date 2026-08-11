import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, Boxes, Activity } from 'lucide-react';
import { request } from '../services/api';
import type { Product } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';

/* ── Stock bar visual ── purely presentational ── */
function StockBar({ current, min }: { current: number; min: number }) {
  const capacity = Math.max(min * 3, current, 1);
  const pct = Math.min(100, Math.round((current / capacity) * 100));
  const low = current <= min;
  const segments = 10;
  const filled = Math.round((pct / 100) * segments);

  return (
    <div className="flex items-center gap-2.5">
      {/* block bar */}
      <div className="flex gap-0.5" aria-label={`${pct}% stock`}>
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className={`h-2 w-2.5 rounded-sm transition-colors ${
              i < filled
                ? low ? 'bg-red-400' : 'bg-emerald-400'
                : 'bg-slate-100'
            }`}
          />
        ))}
      </div>
      <span className={`w-8 text-right text-xs font-semibold tabular-nums ${low ? 'text-red-600' : 'text-slate-600'}`}>
        {current}
      </span>
    </div>
  );
}

/* ───────────────────────────────── Inventory ── */
export function Inventory() {
  const q = useQuery({ queryKey: ['inventory'], queryFn: () => request<any[]>('/inventory') });

  const products: any[] = q.data ?? [];
  const lowCount  = products.filter((p) => p.currentStock <= p.minimumStock).length;
  const goodCount = products.length - lowCount;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Inventory</h1>
        <p className="mt-0.5 text-sm text-slate-500">Live stock levels across all products</p>
      </div>

      {/* Summary pills */}
      {!q.isLoading && products.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm">
            <TrendingUp size={14} className="text-emerald-600" />
            <span className="font-semibold text-emerald-700">{goodCount}</span>
            <span className="text-emerald-600">In Stock</span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-sm">
            <TrendingDown size={14} className="text-red-600" />
            <span className="font-semibold text-red-700">{lowCount}</span>
            <span className="text-red-600">Low Stock</span>
          </div>
        </div>
      )}

      {q.isLoading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : (
        <div className="card-flush overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Warehouse</th>
                  <th>Stock Level</th>
                  <th className="text-right">Min</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p: Product & { status?: string }) => (
                  <tr key={p.id}>
                    <td className="font-medium text-slate-800">{p.name}</td>
                    <td><span className="font-mono text-xs text-slate-500">{p.sku}</span></td>
                    <td>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{p.category}</span>
                    </td>
                    <td className="text-slate-600">{p.warehouse}</td>
                    <td><StockBar current={p.currentStock} min={p.minimumStock} /></td>
                    <td className="text-right tabular-nums text-sm text-slate-500">{p.minimumStock}</td>
                    <td>
                      <StatusBadge value={p.currentStock <= p.minimumStock ? 'LOW_STOCK' : 'IN_STOCK'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!products.length && (
            <EmptyState
              icon={Boxes}
              title="No inventory data"
              description="Add products to start tracking stock levels."
            />
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────────── Stock Movements ── */
export function Movements() {
  const q = useQuery({
    queryKey: ['movements'],
    queryFn: () => request<any>('/inventory/movements'),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Stock Movements</h1>
        <p className="mt-0.5 text-sm text-slate-500">Audit log of all inventory IN / OUT transactions</p>
      </div>

      {q.isLoading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : (
        <div className="card-flush overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Movement</th>
                  <th className="text-right">Quantity</th>
                  <th>Reason</th>
                  <th>Created by</th>
                </tr>
              </thead>
              <tbody>
                {q.data?.data?.map((m: any) => (
                  <tr key={m.id}>
                    <td className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(m.createdAt).toLocaleString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </td>
                    <td>
                      <p className="font-medium text-slate-800">{m.product.name}</p>
                      <p className="font-mono text-xs text-slate-400">{m.product.sku}</p>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                        m.type === 'IN'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-red-50 text-red-700 ring-red-200'
                      }`}>
                        {m.type === 'IN'
                          ? <TrendingUp size={11} />
                          : <TrendingDown size={11} />}
                        {m.type}
                      </span>
                    </td>
                    <td className={`text-right tabular-nums font-semibold ${m.type === 'IN' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {m.type === 'IN' ? '+' : '−'}{m.quantity}
                    </td>
                    <td className="max-w-[200px] truncate text-slate-600">{m.reason}</td>
                    <td className="text-slate-500">{m.createdBy.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!q.data?.data?.length && (
            <EmptyState
              icon={Activity}
              title="No stock movements yet"
              description="Movements are created automatically when challans are confirmed."
            />
          )}
          {(q.data?.total ?? 0) > 0 && (
            <div className="border-t border-slate-50 px-4 py-3">
              <p className="text-xs text-slate-400">
                Showing {q.data.data.length} of {q.data.total} movements
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
