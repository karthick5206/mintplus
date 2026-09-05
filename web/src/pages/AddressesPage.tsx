import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Address } from '../api/types';
import AddressForm from '../components/AddressForm';

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  function load() {
    setIsLoading(true);
    api.get<Address[]>('addresses').then(setAddresses).finally(() => setIsLoading(false));
  }

  useEffect(load, []);

  async function remove(id: string) {
    if (!confirm('Remove this address?')) return;
    await api.delete(`addresses/${id}`);
    load();
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Your addresses</h1>
        <button onClick={() => setShowForm((v) => !v)} className="text-sm font-medium text-brand-500 hover:underline">
          {showForm ? 'Cancel' : '+ Add address'}
        </button>
      </div>

      {showForm && (
        <AddressForm
          onSaved={() => {
            setShowForm(false);
            load();
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {isLoading ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : addresses.length === 0 ? (
        <p className="py-10 text-center text-slate-400">No saved addresses yet.</p>
      ) : (
        <div className="space-y-3">
          {addresses.map((address) => (
            <div key={address.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <div>
                {address.isDefault && (
                  <span className="mb-1 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-600">
                    DEFAULT
                  </span>
                )}
                <p className="text-slate-700">
                  {[address.houseNo, address.addressLine, address.landmark, address.city, address.state, address.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <button onClick={() => remove(address.id)} className="text-xs font-medium text-red-600 hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
