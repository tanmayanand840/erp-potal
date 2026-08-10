import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api, request } from '../services/api';
import { Status } from './Dashboard';
export function CustomerDetail() {
  const { id = '' } = useParams(),
    qc = useQueryClient(),
    q = useQuery({ queryKey: ['customer', id], queryFn: () => request<any>(`/customers/${id}`) }),
    m = useMutation({
      mutationFn: (x: any) => api.post(`/customers/${id}/followups`, x),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['customer', id] }),
    });
  if (!q.data) return <p>Loading…</p>;
  const c = q.data;
  return (
    <>
      <Link className="text-indigo-600" to="/customers">
        ← Customers
      </Link>
      <h1 className="mt-3 text-2xl font-bold">{c.businessName}</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">Customer information</h2>
          <p>{c.name}</p>
          <p>
            {c.mobile} · {c.email}
          </p>
          <p className="mt-2">{c.address}</p>
          <p className="mt-2">
            <Status value={c.status} />
          </p>
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold">Add follow-up</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              m.mutate({ note: f.get('note'), followUpDate: f.get('date') });
            }}
          >
            <textarea name="note" required placeholder="Follow-up note" />
            <input className="mt-2" required name="date" type="datetime-local" />
            <button className="btn mt-3">Add follow-up</button>
          </form>
        </section>
        <section className="card lg:col-span-2">
          <h2 className="mb-3 font-semibold">Follow-up history</h2>
          {c.followUps.map((f: any) => (
            <div className="border-b py-3" key={f.id}>
              <p>{f.note}</p>
              <p className="text-xs text-slate-500">
                {f.createdBy.name} · {new Date(f.followUpDate).toLocaleString()}
              </p>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
export function ChallanDetail() {
  const { id = '' } = useParams(),
    qc = useQueryClient(),
    q = useQuery({ queryKey: ['challan', id], queryFn: () => request<any>(`/challans/${id}`) }),
    confirmation = useMutation({
      mutationFn: () => api.put(`/challans/${id}/confirm`),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['challan', id] }),
    }),
    cancel = useMutation({
      mutationFn: () => api.put(`/challans/${id}/cancel`),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['challan', id] }),
    });
  if (!q.data) return <p>Loading…</p>;
  const c = q.data;
  return (
    <>
      <Link className="text-indigo-600" to="/challans">
        ← Challans
      </Link>
      <div className="mt-3 flex items-center gap-3">
        <h1 className="text-2xl font-bold">{c.challanNumber}</h1>
        <Status value={c.status} />
      </div>
      <p className="mt-2 text-slate-600">Customer: {c.customer.businessName}</p>
      <div className="card mt-5 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Unit price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {c.items.map((i: any) => (
              <tr key={i.id}>
                <td>{i.productNameSnapshot}</td>
                <td>{i.skuSnapshot}</td>
                <td>INR {i.unitPriceSnapshot}</td>
                <td>{i.quantity}</td>
                <td>INR {Number(i.unitPriceSnapshot) * i.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {c.status === 'DRAFT' && (
        <div className="mt-5 flex gap-3">
          <button
            className="btn"
            onClick={() => {
              if (window.confirm('Confirm this challan? Stock will be reduced.'))
                confirmation.mutate();
            }}
          >
            Confirm & reduce stock
          </button>
          <button className="btn-secondary" onClick={() => cancel.mutate()}>
            Cancel draft
          </button>
        </div>
      )}
      {confirmation.isError && (
        <p className="mt-3 text-red-600">Confirmation failed — stock was not changed.</p>
      )}
    </>
  );
}
export function Users() {
  const q = useQuery({ queryKey: ['users'], queryFn: () => request<any[]>('/users') });
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Users</h1>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
