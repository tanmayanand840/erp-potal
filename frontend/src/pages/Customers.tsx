import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, request } from '../services/api';
import type { Customer, Page } from '../types';
export function Customers() {
  const [s, setS] = useState(''),
    [form, setForm] = useState(false),
    qc = useQueryClient();
  const q = useQuery({
    queryKey: ['customers', s],
    queryFn: () => request<Page<Customer>>(`/customers?search=${encodeURIComponent(s)}`),
  });
  const m = useMutation({
    mutationFn: (x: any) => api.post('/customers', x),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      setForm(false);
    },
  });
  return (
    <>
      <div className="mb-5 flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-slate-500">CRM contacts and follow-ups</p>
        </div>
        <button className="btn" onClick={() => setForm(!form)}>
          Add customer
        </button>
      </div>
      {form && <CustomerForm onSave={(x) => m.mutate(x)} busy={m.isPending} />}
      <input
        className="mb-4 max-w-md"
        placeholder="Search name, business, mobile, email"
        value={s}
        onChange={(e) => setS(e.target.value)}
      />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Business</th>
              <th>Mobile</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {q.data?.data.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.businessName}</td>
                <td>{c.mobile}</td>
                <td>{c.status}</td>
                <td>
                  <Link className="text-indigo-600" to={`/customers/${c.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!q.data?.data.length && <p className="p-4 text-sm text-slate-500">No customers found.</p>}
      </div>
    </>
  );
}
function CustomerForm({ onSave, busy }: { onSave: (x: any) => void; busy: boolean }) {
  const [f, setF] = useState<any>({
    name: '',
    businessName: '',
    mobile: '',
    email: '',
    customerType: 'WHOLESALE',
    address: '',
    status: 'LEAD',
  });
  return (
    <form
      className="card mb-4 grid gap-3 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(f);
      }}
    >
      {Object.entries(f).map(([k, v]) => (
        <label className="label" key={k}>
          {k.replace(/([A-Z])/g, ' $1')}{' '}
          {k === 'customerType' || k === 'status' ? (
            <select value={v as string} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
              {(k === 'status'
                ? ['LEAD', 'ACTIVE', 'INACTIVE']
                : ['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : (
            <input
              required={k !== 'email'}
              value={v as string}
              onChange={(e) => setF({ ...f, [k]: e.target.value })}
            />
          )}
        </label>
      ))}
      <button className="btn md:col-span-2" disabled={busy}>
        {busy ? 'Saving…' : 'Save customer'}
      </button>
    </form>
  );
}
