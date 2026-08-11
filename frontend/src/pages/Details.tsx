import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Building2, Phone, Mail, MapPin,
  MessageSquare, Clock, Shield, CheckCircle2,
  AlertTriangle, Loader2, Download,
} from 'lucide-react';
import { api, request } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { Skeleton } from '../components/Skeleton';

function fmt(d: string | Date) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtTime(d: string | Date) {
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ───────────────────────────────────── CustomerDetail ── */
export function CustomerDetail() {
  const { id = '' } = useParams();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['customer', id],
    queryFn: () => request<any>(`/customers/${id}`),
  });

  const addFollowUp = useMutation({
    mutationFn: (x: any) => api.post(`/customers/${id}/followups`, x),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customer', id] }),
  });

  const updateCustomer = useMutation({
    mutationFn: (x: any) => api.put(`/customers/${id}`, x),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customer', id] }),
  });

  if (q.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-7 w-64" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card space-y-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
          <div className="card space-y-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-16 w-full" /></div>
        </div>
      </div>
    );
  }

  if (!q.data) return (
    <div className="flex flex-col items-center py-20 text-center">
      <AlertTriangle size={28} className="mb-2 text-slate-300" />
      <p className="text-sm text-slate-500">Customer not found</p>
      <Link to="/customers" className="btn mt-4">Back to Customers</Link>
    </div>
  );

  const c = q.data;

  return (
    <div className="space-y-5">
      {/* Back nav */}
      <Link to="/customers" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Customers
      </Link>

      {/* Title row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{c.businessName}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{c.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={c.status} />
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{c.customerType}</span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Customer info */}
        <div className="space-y-4 lg:col-span-2">
          <div className="card grid gap-4 sm:grid-cols-2">
            <div>
              <p className="section-title mb-2">Contact</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Phone size={14} className="text-slate-400" />
                  <span className="text-slate-700">{c.mobile}</span>
                </div>
                {c.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail size={14} className="text-slate-400" />
                    <span className="text-slate-700">{c.email}</span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <p className="section-title mb-2">Business</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2 text-sm">
                  <Building2 size={14} className="mt-0.5 flex-shrink-0 text-slate-400" />
                  <span className="text-slate-700">{c.businessName}</span>
                </div>
                {c.gstNumber && (
                  <div className="flex items-center gap-2 text-sm">
                    <Shield size={14} className="text-slate-400" />
                    <span className="font-mono text-xs text-slate-600">{c.gstNumber}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <p className="section-title mb-2">Address</p>
              <div className="flex items-start gap-2 text-sm">
                <MapPin size={14} className="mt-0.5 flex-shrink-0 text-slate-400" />
                <span className="text-slate-700">{c.address}</span>
              </div>
            </div>
            {c.notes && (
              <div className="sm:col-span-2">
                <p className="section-title mb-2">Notes</p>
                <p className="text-sm text-slate-600">{c.notes}</p>
              </div>
            )}
          </div>

          {/* Edit status */}
          <div className="card">
            <p className="section-title mb-3">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {['LEAD', 'ACTIVE', 'INACTIVE'].map((s) => (
                <button
                  key={s}
                  onClick={() => updateCustomer.mutate({ status: s })}
                  disabled={c.status === s || updateCustomer.isPending}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    c.status === s
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Recent challans */}
          {c.challans?.length > 0 && (
            <div className="card-flush overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3">
                <h2 className="text-sm font-semibold text-slate-800">Recent Challans</h2>
              </div>
              <table className="table">
                <thead><tr><th>Challan</th><th>Quantity</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {c.challans.slice(0, 5).map((ch: any) => (
                    <tr key={ch.id}>
                      <td>
                        <Link to={`/challans/${ch.id}`} className="font-mono text-xs font-semibold text-indigo-600 hover:underline">
                          {ch.challanNumber}
                        </Link>
                      </td>
                      <td className="text-slate-600">{ch.totalQuantity}</td>
                      <td><StatusBadge value={ch.status} /></td>
                      <td className="text-xs text-slate-400">{fmt(ch.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right column: follow-ups */}
        <div className="space-y-4">
          {/* Add follow-up */}
          <div className="card">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <MessageSquare size={14} className="text-indigo-500" />
              Add Follow-up
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                addFollowUp.mutate({ note: fd.get('note'), followUpDate: fd.get('date') });
                (e.target as HTMLFormElement).reset();
              }}
              className="space-y-3"
            >
              <div className="input-group">
                <label className="label">Note <span className="text-red-400">*</span></label>
                <textarea name="note" required placeholder="What happened or what to discuss…" />
              </div>
              <div className="input-group">
                <label className="label">Follow-up date <span className="text-red-400">*</span></label>
                <input name="date" type="datetime-local" required />
              </div>
              <button type="submit" className="btn w-full" disabled={addFollowUp.isPending}>
                {addFollowUp.isPending
                  ? <><Loader2 size={14} className="animate-spin" />Saving…</>
                  : 'Add Follow-up'}
              </button>
            </form>
          </div>

          {/* Follow-up timeline */}
          <div className="card">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Clock size={14} className="text-slate-400" />
              Follow-up Timeline
            </h2>
            {c.followUps?.length ? (
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {c.followUps.map((f: any) => (
                  <li key={f.id} className="relative">
                    <span className="absolute -left-[21px] flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-indigo-200">
                      <CheckCircle2 size={12} className="text-indigo-500" />
                    </span>
                    <p className="text-xs font-medium text-slate-400">{fmtTime(f.followUpDate)}</p>
                    <p className="mt-1 text-sm text-slate-700">{f.note}</p>
                    <p className="mt-0.5 text-xs text-slate-400">by {f.createdBy.name}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-center text-sm text-slate-400 py-4">No follow-ups yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────────────── ChallanDetail ── */
export function ChallanDetail() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState('');

  const q = useQuery({
    queryKey: ['challan', id],
    queryFn: () => request<any>(`/challans/${id}`),
  });

  const confirmation = useMutation({
    mutationFn: () => api.put(`/challans/${id}/confirm`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challan', id] });
      setConfirmOpen(false);
    },
  });

  const cancel = useMutation({
    mutationFn: () => api.put(`/challans/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challan', id] }),
  });

  /** Download invoice PDF — purely additive, calls GET /challans/:id/invoice */
  async function downloadInvoice() {
    setInvoiceError('');
    setInvoiceLoading(true);
    try {
      const response = await api.get(`/challans/${id}/invoice`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `Invoice-${q.data?.challanNumber ?? id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        'Failed to download invoice. Please try again.';
      setInvoiceError(msg);
    } finally {
      setInvoiceLoading(false);
    }
  }

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-7 w-48" />
        <div className="card space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      </div>
    );
  }

  if (!q.data) return (
    <div className="flex flex-col items-center py-20 text-center">
      <AlertTriangle size={28} className="mb-2 text-slate-300" />
      <p className="text-sm text-slate-500">Challan not found</p>
      <Link to="/challans" className="btn mt-4">Back to Challans</Link>
    </div>
  );

  const c = q.data;
  const total = c.items.reduce((s: number, i: any) => s + Number(i.unitPriceSnapshot) * i.quantity, 0);

  return (
    <div className="space-y-5">
      <Link to="/challans" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Challans
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-xl font-semibold text-slate-900">{c.challanNumber}</h1>
            <StatusBadge value={c.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {c.customer.businessName} · Created by {c.createdBy.name} · {fmt(c.createdAt)}
          </p>
        </div>

        {c.status === 'DRAFT' && (
          <div className="flex gap-2">
            <button className="btn" onClick={() => setConfirmOpen(true)}>
              <CheckCircle2 size={14} />
              Confirm & Reduce Stock
            </button>
            <button
              className="btn-secondary"
              onClick={() => cancel.mutate()}
              disabled={cancel.isPending}
            >
              {cancel.isPending ? 'Cancelling…' : 'Cancel Draft'}
            </button>
          </div>
        )}

        {c.status === 'CONFIRMED' && (
          <button
            className="btn-secondary"
            onClick={downloadInvoice}
            disabled={invoiceLoading}
            aria-label="Download Invoice PDF"
          >
            {invoiceLoading
              ? <><Loader2 size={14} className="animate-spin" />Generating…</>
              : <><Download size={14} />Download Invoice</>}
          </button>
        )}
      </div>

      {/* Error state */}
      {confirmation.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <strong>Confirmation failed</strong> — stock was not changed. Check if sufficient stock is available.
        </div>
      )}

      {/* Invoice download error */}
      {invoiceError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
          <span>{invoiceError}</span>
        </div>
      )}

      {/* Items table */}
      <div className="card-flush overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th className="text-right">Unit Price</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {c.items.map((i: any) => (
              <tr key={i.id}>
                <td className="font-medium text-slate-800">{i.productNameSnapshot}</td>
                <td><span className="font-mono text-xs text-slate-500">{i.skuSnapshot}</span></td>
                <td className="text-right tabular-nums">₹{Number(i.unitPriceSnapshot).toLocaleString('en-IN')}</td>
                <td className="text-right tabular-nums font-medium">{i.quantity}</td>
                <td className="text-right tabular-nums font-semibold">
                  ₹{(Number(i.unitPriceSnapshot) * i.quantity).toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200">
              <td colSpan={3} className="px-4 py-3 text-right text-sm font-semibold text-slate-700">Total</td>
              <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-500">{c.totalQuantity} units</td>
              <td className="px-4 py-3 text-right tabular-nums text-base font-semibold text-slate-900">
                ₹{total.toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Confirm modal — calls same existing API */}
      <ConfirmModal
        open={confirmOpen}
        title="Confirm Sales Challan?"
        description="This will permanently reduce inventory stock. This action cannot be undone."
        details={[
          { label: 'Challan',   value: c.challanNumber },
          { label: 'Customer',  value: c.customer.businessName },
          { label: 'Items',     value: c.items.length },
          { label: 'Quantity',  value: `${c.totalQuantity} units` },
          { label: 'Total',     value: `₹${total.toLocaleString('en-IN')}` },
        ]}
        confirmLabel="Confirm & Reduce Stock"
        danger
        busy={confirmation.isPending}
        onConfirm={() => confirmation.mutate()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

/* ───────────────────────────────────── Users ── */
export function Users() {
  const q = useQuery({ queryKey: ['users'], queryFn: () => request<any[]>('/users') });

  const ROLE_COLORS: Record<string, string> = {
    ADMIN:     'bg-violet-100 text-violet-700',
    SALES:     'bg-blue-100 text-blue-700',
    WAREHOUSE: 'bg-amber-100 text-amber-700',
    ACCOUNTS:  'bg-emerald-100 text-emerald-700',
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Users</h1>
        <p className="mt-0.5 text-sm text-slate-500">Team members with system access</p>
      </div>

      <div className="card-flush overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {u.name.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-800">{u.name}</span>
                  </div>
                </td>
                <td className="text-slate-500">{u.email}</td>
                <td>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${ROLE_COLORS[u.role] ?? 'bg-slate-100 text-slate-600'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="text-xs text-slate-400">{u.createdAt ? fmt(u.createdAt) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!q.isLoading && !q.data?.length && (
          <div className="flex flex-col items-center py-12 text-center">
            <p className="text-sm text-slate-400">No users found</p>
          </div>
        )}
      </div>
    </div>
  );
}
