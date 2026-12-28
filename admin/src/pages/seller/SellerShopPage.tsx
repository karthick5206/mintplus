import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { sellerApi, sellerUploadImage, type SellerInfo } from '../../api/sellerClient';
import ImageUploadField from '../../components/ImageUploadField';
import PasswordInput from '../../components/PasswordInput';
import { useSeller } from './SellerAuth';

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500';

/** The seller's own public shop page details, and their password. The shop's link name and
 * business name stay with Mint+. */
export default function SellerShopPage() {
  const { seller } = useSeller();
  const shop = seller?.vendor.shop;
  const [logoUrl, setLogoUrl] = useState(shop?.logoUrl ?? '');
  const [tagline, setTagline] = useState(shop?.tagline ?? '');
  const [about, setAbout] = useState(shop?.about ?? '');
  const [instagram, setInstagram] = useState(shop?.instagram ?? '');
  const [whatsapp, setWhatsapp] = useState(shop?.whatsapp ?? '');
  const [saving, setSaving] = useState(false);
  const [shopMsg, setShopMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const shopUrl = shop?.slug
    ? shop.slug === 'yummtumm'
      ? 'https://mintplus.co.in/yummtumm'
      : `https://mintplus.co.in/store/${shop.slug}`
    : null;

  async function saveShop(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setShopMsg(null);
    try {
      await sellerApi.patch<SellerInfo>('shop', {
        logoUrl: logoUrl || null,
        tagline: tagline.trim() || null,
        about: about.trim() || null,
        instagram: instagram.trim().replace(/^@/, '') || null,
        whatsapp: whatsapp.replace(/\D/g, '').slice(-10) || null,
      });
      setShopMsg({ ok: true, text: 'Saved. Your shop page shows the changes straight away.' });
    } catch (err) {
      setShopMsg({ ok: false, text: err instanceof ApiError ? err.message : 'Could not save, please try again' });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (next.length < 8) return setPwMsg({ ok: false, text: 'The new password needs at least 8 characters.' });
    if (next !== confirm) return setPwMsg({ ok: false, text: 'The two new passwords do not match.' });
    setPwBusy(true);
    try {
      await sellerApi.post('change-password', { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirm('');
      setPwMsg({ ok: true, text: 'Password changed. Use the new password next time you sign in.' });
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof ApiError ? err.message : 'Could not change the password' });
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Your shop page</h1>
        <p className="mt-1 text-sm text-slate-500">
          What customers see about you on Mint+.
          {shopUrl && (
            <>
              {' '}
              <a href={shopUrl} target="_blank" rel="noreferrer" className="font-semibold text-red-600 hover:underline">
                View your shop
              </a>
            </>
          )}
        </p>
      </div>

      <form onSubmit={saveShop} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <ImageUploadField label="Logo" value={logoUrl} onChange={setLogoUrl} upload={sellerUploadImage} />
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Tagline</label>
          <input className={inputCls} maxLength={120} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Traditional taste… naturally yours" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">About your shop</label>
          <textarea className={inputCls} rows={4} maxLength={1000} value={about} onChange={(e) => setAbout(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Instagram (without @)</label>
            <input className={inputCls} value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="yourshop" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">WhatsApp number</label>
            <input className={inputCls} inputMode="numeric" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="10-digit mobile" />
          </div>
        </div>
        {shopMsg && <p className={`text-sm ${shopMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{shopMsg.text}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save shop page'}
        </button>
      </form>

      <form onSubmit={changePassword} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">Change password</h2>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Current password</label>
          <PasswordInput className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">New password (at least 8 characters)</label>
          <PasswordInput className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">New password again</label>
          <PasswordInput className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
        {pwMsg && <p className={`text-sm ${pwMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{pwMsg.text}</p>}
        <button
          type="submit"
          disabled={pwBusy || !current || !next || !confirm}
          className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
        >
          {pwBusy ? 'Changing…' : 'Change password'}
        </button>
      </form>
    </div>
  );
}
