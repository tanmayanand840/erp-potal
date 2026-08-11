import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, Plus, Users, X, ChevronRight } from 'lucide-react';
import { api, request } from '../services/api';
import type { Customer, Page } from '../types';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeleton';

const STATUS_FILTERS = ['ALL', 'LEAD', 'ACTIVE', 'INACTIVE'] as const;
type StatusFilter = typeof STATUS_FILTERS[number];

const TYPE_LABELS: Record<string, string> = {
  RETAIL: 'Retail', WHOLESALE: 'Wholesale', DISTRIBUTOR: 'Distributor',
};

export function Customers() {
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [showForm, setShowForm]        = useState(false);
  const qc = useQueryClient();

  const queryParams = new URLSearchParams({ search });
  if (statusFilter !== 'ALL') queryParams.set('status', statusFilter);

  const q = useQuery({
    queryKey: ['customers', search, statusFilter],
    queryFn: () => request<Page<Customer>>(`/customers?${queryParams}`),
  });

  const m = useMutation({
    mutationFn: (x: any) => api.post('/customers', x),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      setShowForm(false);
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        description="Manage CRM contacts and follow-ups"
        action={
          <button className="btn" onClick={() => setShowForm((v) => !v)}>
            <Plus size={15} />
            Add Customer
          </button>
        }
      />

      {/* Slide-in form */}
      {showForm && (
        <CustomerForm
          onSave={(x) => m.mutate(x)}
          busy={m.isPending}
          onClose={() => setShowForm(false)}
          error={m.isError ? 'Failed to create customer. Check required fields.' : ''}
        />
      )}

      {/* Search + filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="pl-9"
            placeholder="Search name, business, mobile, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {q.isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : (
        <div className="card-flush overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Mobile</th>
                <th>Type</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {q.data?.data.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div>
                      <p className="font-medium text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.businessName}</p>
                    </div>
                  </td>
                  <td className="text-slate-600">{c.mobile}</td>
                  <td>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {TYPE_LABELS[c.customerType] ?? c.customerType}
                    </span>
                  </td>
                  <td><StatusBadge value={c.status} /></td>
                  <td className="text-right">
                    <Link
                      to={`/customers/${c.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      View <ChevronRight size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!q.isLoading && !q.data?.data.length && (
            <EmptyState
              icon={Users}
              title={search ? 'No customers match your search' : 'No customers yet'}
              description={search ? 'Try a different name, mobile, or email.' : 'Add your first customer to start managing relationships.'}
              action={
                !search && (
                  <button className="btn" onClick={() => setShowForm(true)}>
                    <Plus size={14} /> Add Customer
                  </button>
                )
              }
            />
          )}

          {/* Pagination hint */}
          {(q.data?.total ?? 0) > 0 && (
            <div className="border-t border-slate-50 px-4 py-3">
              <p className="text-xs text-slate-400">
                Showing {q.data!.data.length} of {q.data!.total} customers
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Add Customer Form ── */
function CustomerForm({
  onSave,
  busy,
  onClose,
  error,
}: {
  onSave: (x: any) => void;
  busy: boolean;
  onClose: () => void;
  error: string;
}) {
  const [f, setF] = useState<any>({
    name: '',
    businessName: '',
    mobile: '',
    email: '',
    customerType: 'WHOLESALE',
    address: '',
    status: 'LEAD',
  });

  const set = (k: string, v: string) => setF((prev: any) => ({ ...prev, [k]: v }));

  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">New Customer</h2>
        <button onClick={onClose} className="btn-ghost btn-sm">
          <X size={14} /> Close
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => { e.preventDefault(); onSave(f); }}
        className="grid gap-3 sm:grid-cols-2"
      >
        <div className="input-group">
          <label className="label">Full name <span className="text-red-400">*</span></label>
          <input required value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Contact person" />
        </div>
        <div className="input-group">
          <label className="label">Business name <span className="text-red-400">*</span></label>
          <input required value={f.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Company or trade name" />
        </div>
        <div className="input-group">
          <label className="label">Mobile <span className="text-red-400">*</span></label>
          <input required value={f.mobile} onChange={(e) => set('mobile', e.target.value)} placeholder="10-digit number" />
        </div>
        <div className="input-group">
          <label className="label">Email</label>
          <input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="optional" />
        </div>
        <div className="input-group">
          <label className="label">Customer type <span className="text-red-400">*</span></label>
          <select value={f.customerType} onChange={(e) => set('customerType', e.target.value)}>
            {['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'].map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label className="label">Status</label>
          <select value={f.status} onChange={(e) => set('status', e.target.value)}>
            {['LEAD', 'ACTIVE', 'INACTIVE'].map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div className="input-group sm:col-span-2">
          <label className="label">Address <span className="text-red-400">*</span></label>
          <input required value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Full address" />
        </div>

        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Saving…' : 'Save Customer'}
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
