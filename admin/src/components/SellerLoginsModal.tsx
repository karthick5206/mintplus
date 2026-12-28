import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import type { SellerLogin, Vendor } from '../api/types';
import Modal from './Modal';

// Live sellers use their own address; locally the portal is just /seller on this app.
const SELLER_PORTAL_URL = window.location.hostname.endsWith('mintplus.co.in')
  ? 'https://seller.mintplus.co.in'
  : `${window.location.origin}/seller`;

/** Seller-portal logins for one vendor: create, reset password, remove. */
export default function SellerLoginsModal({ vendor, onClose }: { vendor: Vendor; onClose: () => void }) {
  const [logins, setLogins] = useState<SellerLogin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: vendor.contactName ?? '', email: vendor.email ?? '', password: '' });
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  async function load() {
    try {
      setLogins(await api.get<SellerLogin[]>(`admin/vendors/${vendor.id}/logins`));
    } catch {
      setError('Could not load seller logins');
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function suggestPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const bytes = crypto.getRandomValues(new Uint32Array(10));
    setForm((f) => ({ ...f, password: Array.from(bytes, (b) => chars[b % chars.length]).join('') }));
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post(`admin/vendors/${vendor.id}/logins`, form);
      setCreated({ email: form.email.trim().toLowerCase(), password: form.password });
      setForm({ name: '', email: '', password: '' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the login');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(login: SellerLogin) {
    const password = prompt(`New password for ${login.email} (at least 8 characters):`);
    if (!password) return;
    setError(null);
    try {
      await api.patch(`admin/vendors/${vendor.id}/logins/${login.id}/password`, { password });
      setCreated({ email: login.email, password });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change the password');
    }
  }

  async function remove(login: SellerLogin) {
    if (!confirm(`Remove the seller login ${login.email}? They will no longer be able to sign in.`)) return;
    setError(null);
    try {
      await api.delete(`admin/vendors/${vendor.id}/logins/${login.id}`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove the login');
    }
  }

  const shareText = created
    ? `Your Mint+ seller account is ready.\nSign in: ${SELLER_PORTAL_URL}\nEmail: ${created.email}\nPassword: ${created.password}\nPlease change it from "Forgot password" after your first sign-in.`
    : '';

  return (
    <Modal title={`Seller logins: ${vendor.name}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          People with a seller login can add products (Mint+ approves them before they go live), update stock and handle this
          vendor's orders at <span className="font-medium text-slate-800">{SELLER_PORTAL_URL}</span>. They can't see anything
          from other vendors.
        </p>
        {vendor.status !== 'APPROVED' && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This vendor is {vendor.status.toLowerCase()}, so its logins can't sign in until you approve it.
          </p>
        )}

        {created && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm">
            <p className="mb-1 font-medium text-green-800">Login ready. Send these details to the seller:</p>
            <pre className="whitespace-pre-wrap break-all font-sans text-xs text-green-900">{shareText}</pre>
            <div className="mt-2 flex gap-3 text-xs font-medium">
              <button type="button" onClick={() => navigator.clipboard.writeText(shareText)} className="text-green-800 hover:underline">
                Copy
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="text-green-800 hover:underline"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">Current logins</h3>
          {logins === null ? (
            <p className="text-sm text-slate-400">Loading…</p>
          ) : logins.length === 0 ? (
            <p className="text-sm text-slate-500">No seller logins yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {logins.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block font-medium text-slate-800">{l.name}</span>
                    <span className="block break-all text-xs text-slate-500">{l.email}</span>
                  </span>
                  <span className="flex gap-3 text-xs font-medium">
                    <button onClick={() => resetPassword(l)} className="text-slate-600 hover:underline">
                      Set password
                    </button>
                    <button onClick={() => remove(l)} className="text-red-600 hover:underline">
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={create} className="space-y-3 rounded-lg border border-slate-200 p-3">
          <h3 className="text-sm font-semibold text-slate-800">Add a seller login</h3>
          <input
            required
            minLength={2}
            placeholder="Person's name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email (used to sign in)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              required
              minLength={8}
              placeholder="Password (min 8 characters)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button type="button" onClick={suggestPassword} className="whitespace-nowrap rounded-lg border border-slate-300 px-3 text-xs font-medium">
              Suggest
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Creating…' : 'Create login'}
          </button>
        </form>
      </div>
    </Modal>
  );
}
