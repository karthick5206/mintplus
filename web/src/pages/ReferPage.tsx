import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function buildInviteLink(referralCode: string) {
  return `${window.location.origin}/signup?ref=${encodeURIComponent(referralCode)}`;
}

function buildInviteMessage(referralCode: string) {
  return `Join MintPlus using my referral code ${referralCode} and we'll both earn rewards! ${buildInviteLink(referralCode)}`;
}

export default function ReferPage() {
  const { customer } = useAuth();
  const [copiedWhat, setCopiedWhat] = useState<'code' | 'link' | null>(null);

  if (!customer) return null;
  const referralCode = customer.referralCode;
  const inviteLink = buildInviteLink(referralCode);
  const inviteMessage = buildInviteMessage(referralCode);

  async function copyToClipboard(text: string, what: 'code' | 'link') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWhat(what);
      setTimeout(() => setCopiedWhat((current) => (current === what ? null : current)), 2000);
    } catch {
      // Clipboard API can be blocked (permissions, insecure context); the text is still visible
      // on screen for the customer to select and copy manually, so this is a silent no-op.
    }
  }

  function openShareTarget(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const canUseWebShare = typeof navigator !== 'undefined' && 'share' in navigator;

  async function shareNative() {
    try {
      await (navigator as Navigator & { share: (data: ShareData) => Promise<void> }).share({
        title: 'Join MintPlus',
        text: inviteMessage,
        url: inviteLink,
      });
    } catch {
      // User cancelled the native share sheet -- nothing to do.
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-bold text-slate-900">Refer a friend</h1>

      <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-center text-white">
        <p className="text-sm text-white/90">Invite friends to MintPlus and you'll both get rewards.</p>
        <p className="mt-4 text-3xl font-bold tracking-widest">{referralCode}</p>
      </div>

      {canUseWebShare && (
        <button
          onClick={shareNative}
          className="mt-4 w-full rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Share invite
        </button>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          onClick={() => copyToClipboard(referralCode, 'code')}
          className="rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {copiedWhat === 'code' ? 'Code copied!' : 'Copy code'}
        </button>
        <button
          onClick={() => copyToClipboard(inviteLink, 'link')}
          className="rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {copiedWhat === 'link' ? 'Link copied!' : 'Copy invite link'}
        </button>
        <button
          onClick={() => openShareTarget(`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`)}
          className="rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          WhatsApp
        </button>
        <button
          onClick={() => openShareTarget(`sms:?body=${encodeURIComponent(inviteMessage)}`)}
          className="rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Message
        </button>
        <button
          onClick={() =>
            openShareTarget(`mailto:?subject=${encodeURIComponent('Join me on MintPlus')}&body=${encodeURIComponent(inviteMessage)}`)
          }
          className="col-span-2 rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Email
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-slate-400">
        Your friend gets this link, signs up, and their referral code is filled in automatically.
      </p>
    </div>
  );
}
