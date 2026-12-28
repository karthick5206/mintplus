import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { AdminOrder, CreditNote, OrderStatus, PaymentStatus, Return, VendorOrder } from '../api/types';
import Badge from './Badge';
import Modal from './Modal';

const EMPTY_CREDIT_NOTE_FORM = { reason: '', taxableAdjustment: '', cgstAdjustment: '', sgstAdjustment: '', igstAdjustment: '' };

const ORDER_STATUS_OPTIONS: OrderStatus[] = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = ['PENDING', 'SUCCESS', 'FAILED'];
const LOCKED_VENDOR_STATUSES: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

export default function OrderDetailModal({
  order,
  onClose,
  onUpdated,
}: {
  order: AdminOrder;
  onClose: () => void;
  onUpdated: (order: AdminOrder) => void;
}) {
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries(order.items.map((item) => [item.id, item.quantity])),
  );
  const [note, setNote] = useState(order.adminNote ?? '');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [showCreditNoteForm, setShowCreditNoteForm] = useState(false);
  const [creditNoteForm, setCreditNoteForm] = useState(EMPTY_CREDIT_NOTE_FORM);
  const [isLoadingCreditNoteLink, setIsLoadingCreditNoteLink] = useState<string | null>(null);
  const [cancellingVendorOrderId, setCancellingVendorOrderId] = useState<string | null>(null);
  const [vendorCancelReason, setVendorCancelReason] = useState('');
  const [refundingVendorOrderId, setRefundingVendorOrderId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundNote, setRefundNote] = useState('');
  const [returningVendorOrderId, setReturningVendorOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});
  const [returnRestock, setReturnRestock] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api
      .get<CreditNote[]>(`admin/orders/${order.id}/credit-notes`)
      .then(setCreditNotes)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);

  const isLocked = order.orderStatus === 'DELIVERED' || order.orderStatus === 'CANCELLED';
  const itemsDirty = order.items.some((item) => quantities[item.id] !== item.quantity);

  async function run<T>(action: () => Promise<T>) {
    setIsBusy(true);
    setError(null);
    try {
      const updated = (await action()) as unknown as AdminOrder;
      onUpdated(updated);
      return updated;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
      throw e;
    } finally {
      setIsBusy(false);
    }
  }

  async function saveVendorStatus(vendorOrderId: string, orderStatus: OrderStatus) {
    await run(() =>
      api.patch<AdminOrder>(`admin/orders/${order.id}/vendor-orders/${vendorOrderId}/status`, { orderStatus }),
    ).catch(() => {});
  }

  async function savePaymentStatus(paymentStatus: PaymentStatus) {
    await run(() => api.patch<AdminOrder>(`admin/orders/${order.id}/payment-status`, { paymentStatus })).catch(() => {});
  }

  async function submitRefund(vendorOrderId: string) {
    await run(() =>
      api.post<AdminOrder>(`admin/orders/${order.id}/vendor-orders/${vendorOrderId}/refund`, {
        amount: Number(refundAmount),
        note: refundNote.trim() || undefined,
      }),
    ).catch(() => {});
    setRefundingVendorOrderId(null);
  }

  async function submitVendorCancel(vendorOrderId: string) {
    if (vendorCancelReason.trim().length < 3) {
      setError('Cancellation reason must be at least 3 characters');
      return;
    }
    await run(() =>
      api.post<AdminOrder>(`admin/orders/${order.id}/vendor-orders/${vendorOrderId}/cancel`, {
        reason: vendorCancelReason,
      }),
    ).catch(() => {});
    setCancellingVendorOrderId(null);
    setVendorCancelReason('');
  }

  function openReturn(vendorOrder: VendorOrder) {
    setReturningVendorOrderId(vendorOrder.id);
    setReturnReason('');
    setReturnQuantities(Object.fromEntries(vendorOrder.items.map((item) => [item.id, 0])));
    setReturnRestock(Object.fromEntries(vendorOrder.items.map((item) => [item.id, true])));
  }

  async function submitReturn(vendorOrder: VendorOrder) {
    if (returnReason.trim().length < 3) {
      setError('Return reason must be at least 3 characters');
      return;
    }
    const items = vendorOrder.items
      .map((item) => ({ orderItemId: item.id, quantity: returnQuantities[item.id] ?? 0, restock: returnRestock[item.id] ?? true }))
      .filter((line) => line.quantity > 0);
    if (items.length === 0) {
      setError('Enter a quantity for at least one item to return');
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      await api.post<Return>('admin/returns', { vendorOrderId: vendorOrder.id, reason: returnReason, items });
      setReturningVendorOrderId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create return');
    } finally {
      setIsBusy(false);
    }
  }

  async function saveItems() {
    const items = order.items.map((item) => ({ itemId: item.id, quantity: quantities[item.id] }));
    await run(() => api.patch<AdminOrder>(`admin/orders/${order.id}/items`, { items })).catch(() => {});
  }

  async function saveNote() {
    await run(() => api.patch<AdminOrder>(`admin/orders/${order.id}/note`, { note })).catch(() => {});
  }

  async function viewInvoice() {
    setIsLoadingInvoice(true);
    setError(null);
    try {
      const { url } = await api.get<{ url: string }>(`admin/orders/${order.id}/invoice-link`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Could not open invoice');
    } finally {
      setIsLoadingInvoice(false);
    }
  }

  async function submitCancel() {
    if (cancelReason.trim().length < 3) {
      setError('Cancellation reason must be at least 3 characters');
      return;
    }
    await run(() => api.post<AdminOrder>(`admin/orders/${order.id}/cancel`, { reason: cancelReason })).catch(
      () => {},
    );
    setShowCancelForm(false);
  }

  async function submitCreditNote() {
    if (creditNoteForm.reason.trim().length < 3) {
      setError('Credit note reason must be at least 3 characters');
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const created = await api.post<CreditNote>(`admin/orders/${order.id}/credit-notes`, {
        reason: creditNoteForm.reason,
        taxableAdjustment: creditNoteForm.taxableAdjustment ? Number(creditNoteForm.taxableAdjustment) : 0,
        cgstAdjustment: creditNoteForm.cgstAdjustment ? Number(creditNoteForm.cgstAdjustment) : 0,
        sgstAdjustment: creditNoteForm.sgstAdjustment ? Number(creditNoteForm.sgstAdjustment) : 0,
        igstAdjustment: creditNoteForm.igstAdjustment ? Number(creditNoteForm.igstAdjustment) : 0,
      });
      setCreditNotes((prev) => [created, ...prev]);
      setCreditNoteForm(EMPTY_CREDIT_NOTE_FORM);
      setShowCreditNoteForm(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to issue credit note');
    } finally {
      setIsBusy(false);
    }
  }

  async function viewCreditNote(id: string) {
    setIsLoadingCreditNoteLink(id);
    setError(null);
    try {
      const { url } = await api.get<{ url: string }>(`admin/orders/${order.id}/credit-notes/${id}/link`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Could not open credit note');
    } finally {
      setIsLoadingCreditNoteLink(null);
    }
  }

  return (
    <Modal title={`Order ${order.orderNumber ?? order.id.slice(0, 8)}`} onClose={onClose}>
      <div className="space-y-5">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <section className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs uppercase text-slate-400">Customer</p>
            <p className="font-medium text-slate-800">{order.customer.name ?? '—'}</p>
            <p className="text-xs text-slate-500">{order.customer.email}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-400">Placed</p>
            <p className="text-slate-700">{new Date(order.createdAt).toLocaleString()}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs uppercase text-slate-400">Delivery address</p>
            <p className="text-slate-700">
              {[order.address.houseNo, order.address.addressLine, order.address.landmark, order.address.city, order.address.state, order.address.pincode]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        </section>

        {order.orderStatus === 'CANCELLED' && (
          <section className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <p className="font-medium">Cancelled {order.cancelledAt ? new Date(order.cancelledAt).toLocaleString() : ''}</p>
            <p>{order.cancelReason}</p>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium uppercase text-slate-400">
              Status {order.vendorOrders.length > 1 && <span className="normal-case text-slate-400">(overall: {order.orderStatus})</span>}
            </p>
            {isLocked && <span className="text-xs text-slate-400">Locked — no further edits</span>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              Payment:
              <select
                value={order.paymentStatus}
                disabled={isBusy}
                onChange={(e) => savePaymentStatus(e.target.value as PaymentStatus)}
                className="rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:opacity-50"
              >
                {PAYMENT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <Badge value={order.paymentMode} />
          </div>
          {order.paymentMode === 'UPI' && (
            <p className={`mt-2 rounded-lg px-3 py-2 text-xs ${order.paymentStatus === 'SUCCESS' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
              {order.paymentStatus === 'SUCCESS' ? (
                <>UPI payment confirmed{order.paymentRef ? <> · reference <b>{order.paymentRef}</b></> : null}. Sellers can ship.</>
              ) : (
                <>
                  Find a UPI payment of <b>₹{order.orderAmount.toLocaleString('en-IN')}</b>
                  {order.paymentRef ? <> with the note <b>MintPlus {order.paymentRef}</b></> : null} in your Paytm business app, then set Payment to <b>SUCCESS</b>.
                  Sellers can't ship until then, and they're emailed when you do.
                </>
              )}
            </p>
          )}
        </section>

        <section className="space-y-4">
          <p className="text-xs font-medium uppercase text-slate-400">Items by vendor</p>
          {order.vendorOrders.map((vendorOrder) => {
            const vendorLocked = LOCKED_VENDOR_STATUSES.includes(vendorOrder.status);
            return (
              <div key={vendorOrder.id} className="rounded-lg border border-slate-200 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">{vendorOrder.vendorName ?? 'Vendor'}</p>
                  <div className="flex items-center gap-2">
                    <select
                      value={vendorOrder.status}
                      disabled={isBusy || vendorLocked}
                      onChange={(e) => saveVendorStatus(vendorOrder.id, e.target.value as OrderStatus)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
                    >
                      {ORDER_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {!vendorLocked && (
                      <button
                        onClick={() => setCancellingVendorOrderId(vendorOrder.id)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                    {vendorOrder.status === 'DELIVERED' && (
                      <button
                        onClick={() => openReturn(vendorOrder)}
                        className="text-xs font-medium text-amber-700 hover:underline"
                      >
                        Initiate return
                      </button>
                    )}
                  </div>
                </div>

                {vendorOrder.status === 'CANCELLED' && vendorOrder.cancelReason && (
                  <p className="mb-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">{vendorOrder.cancelReason}</p>
                )}

                {/* Paid online and cancelled: the money has to go back. Record it once sent. */}
                {vendorOrder.status === 'CANCELLED' && order.paymentStatus === 'SUCCESS' && (
                  vendorOrder.refundedAt ? (
                    <p className="mb-2 rounded bg-green-50 px-2 py-1 text-xs text-green-800">
                      Refunded ₹{Number(vendorOrder.refundedAmount ?? 0).toLocaleString('en-IN')} on{' '}
                      {new Date(vendorOrder.refundedAt).toLocaleDateString()}
                      {vendorOrder.refundNote ? ` · ${vendorOrder.refundNote}` : ''}
                    </p>
                  ) : refundingVendorOrderId === vendorOrder.id ? (
                    <div className="mb-2 space-y-2 rounded-lg bg-amber-50 p-2">
                      <label className="block text-xs font-medium text-slate-700">Refund amount (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                      />
                      <input
                        value={refundNote}
                        onChange={(e) => setRefundNote(e.target.value)}
                        placeholder="Note for the customer, e.g. Sent by UPI, ref 1234 (optional)"
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => submitRefund(vendorOrder.id)}
                          disabled={isBusy || !(Number(refundAmount) > 0)}
                          className="rounded-lg bg-green-700 px-3 py-1 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          Record refund and email customer
                        </button>
                        <button
                          onClick={() => setRefundingVendorOrderId(null)}
                          className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Back
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-2 flex items-center justify-between rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
                      <span>Paid online · refund pending</span>
                      <button
                        onClick={() => {
                          setRefundingVendorOrderId(vendorOrder.id);
                          setRefundAmount(String(vendorOrder.subtotal + vendorOrder.gstTotal + vendorOrder.deliveryTotal));
                          setRefundNote('');
                        }}
                        className="font-semibold underline"
                      >
                        Mark refunded
                      </button>
                    </div>
                  )
                )}

                {cancellingVendorOrderId === vendorOrder.id && (
                  <div className="mb-2 space-y-2 rounded-lg bg-red-50 p-2">
                    <textarea
                      value={vendorCancelReason}
                      onChange={(e) => setVendorCancelReason(e.target.value)}
                      rows={2}
                      placeholder="Cancellation reason"
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => submitVendorCancel(vendorOrder.id)}
                        disabled={isBusy}
                        className="rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setCancellingVendorOrderId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                {returningVendorOrderId === vendorOrder.id && (
                  <div className="mb-2 space-y-2 rounded-lg bg-amber-50 p-2">
                    <textarea
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      rows={2}
                      placeholder="Return reason"
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    {vendorOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex-1">{item.productName}</span>
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={returnRestock[item.id] ?? true}
                            onChange={(e) => setReturnRestock((r) => ({ ...r, [item.id]: e.target.checked }))}
                          />
                          restock
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={item.quantity}
                          value={returnQuantities[item.id] ?? 0}
                          onChange={(e) =>
                            setReturnQuantities((q) => ({
                              ...q,
                              [item.id]: Math.max(0, Math.min(item.quantity, Number(e.target.value))),
                            }))
                          }
                          className="w-14 rounded border border-slate-300 px-1 py-0.5 text-center"
                        />
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <button
                        onClick={() => submitReturn(vendorOrder)}
                        disabled={isBusy}
                        className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        Create return
                      </button>
                      <button
                        onClick={() => setReturningVendorOrderId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {vendorOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 text-sm">
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">{item.productName}</p>
                        <p className="text-xs text-slate-500">
                          ₹{item.price.toFixed(2)} {item.units ? `· ${item.units}` : ''}
                        </p>
                      </div>
                      <input
                        type="number"
                        min={0}
                        value={quantities[item.id]}
                        disabled={isLocked || vendorLocked || isBusy}
                        onChange={(e) =>
                          setQuantities((q) => ({ ...q, [item.id]: Math.max(0, Number(e.target.value)) }))
                        }
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm disabled:opacity-50"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {!isLocked && itemsDirty && (
            <button
              onClick={saveItems}
              disabled={isBusy}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 disabled:opacity-50"
            >
              Save item changes
            </button>
          )}
        </section>

        <section className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">{order.showGst ? 'Subtotal + GST' : 'Subtotal'}</span>
          <span className="text-right">
            ₹{(order.orderAmount - (order.showDelivery ? order.deliveryTotal : 0)).toFixed(2)}
            {order.showGst && ` (incl. ₹${order.gstTotal.toFixed(2)} GST)`}
          </span>
          <span className="text-slate-500">Delivery</span>
          <span className="text-right">₹{order.deliveryTotal.toFixed(2)}</span>
          {order.couponAmount > 0 && (
            <>
              <span className="text-slate-500">Coupon discount</span>
              <span className="text-right">-₹{order.couponAmount.toFixed(2)}</span>
            </>
          )}
          <span className="font-semibold text-slate-800">Total</span>
          <span className="text-right font-semibold text-slate-800">₹{order.orderAmount.toFixed(2)}</span>
        </section>

        <button
          onClick={viewInvoice}
          disabled={isLoadingInvoice}
          className="w-full rounded-lg border border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {isLoadingInvoice ? 'Opening invoice…' : 'View / print invoice'}
        </button>

        <section className="border-t border-slate-200 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium uppercase text-slate-400">Credit notes</p>
            {!showCreditNoteForm && (
              <button
                onClick={() => setShowCreditNoteForm(true)}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                + Issue credit note
              </button>
            )}
          </div>

          {creditNotes.length > 0 && (
            <div className="mb-2 space-y-1.5">
              {creditNotes.map((cn) => (
                <div
                  key={cn.id}
                  className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-amber-900">
                      CN-{String(cn.sequenceNo).padStart(6, '0')} &middot; ₹{cn.totalAdjustment.toFixed(2)}
                    </p>
                    <p className="text-xs text-amber-700">{cn.reason}</p>
                  </div>
                  <button
                    onClick={() => viewCreditNote(cn.id)}
                    disabled={isLoadingCreditNoteLink === cn.id}
                    className="text-xs font-medium text-amber-800 hover:underline disabled:opacity-50"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}

          {showCreditNoteForm && (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <textarea
                value={creditNoteForm.reason}
                onChange={(e) => setCreditNoteForm({ ...creditNoteForm, reason: e.target.value })}
                rows={2}
                placeholder="Reason (e.g. tax rate correction, item returned)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-500">
                  Taxable value
                  <input
                    type="number"
                    step="0.01"
                    value={creditNoteForm.taxableAdjustment}
                    onChange={(e) => setCreditNoteForm({ ...creditNoteForm, taxableAdjustment: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  CGST
                  <input
                    type="number"
                    step="0.01"
                    value={creditNoteForm.cgstAdjustment}
                    onChange={(e) => setCreditNoteForm({ ...creditNoteForm, cgstAdjustment: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  SGST
                  <input
                    type="number"
                    step="0.01"
                    value={creditNoteForm.sgstAdjustment}
                    onChange={(e) => setCreditNoteForm({ ...creditNoteForm, sgstAdjustment: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  IGST
                  <input
                    type="number"
                    step="0.01"
                    value={creditNoteForm.igstAdjustment}
                    onChange={(e) => setCreditNoteForm({ ...creditNoteForm, igstAdjustment: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={submitCreditNote}
                  disabled={isBusy}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Issue credit note
                </button>
                <button
                  onClick={() => {
                    setShowCreditNoteForm(false);
                    setCreditNoteForm(EMPTY_CREDIT_NOTE_FORM);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </section>

        <section>
          <p className="mb-1 text-xs font-medium uppercase text-slate-400">Internal note</p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Not visible to the customer"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          {note !== (order.adminNote ?? '') && (
            <button
              onClick={saveNote}
              disabled={isBusy}
              className="mt-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 disabled:opacity-50"
            >
              Save note
            </button>
          )}
        </section>

        {!isLocked && (
          <section className="border-t border-slate-200 pt-4">
            {!showCancelForm ? (
              <button
                onClick={() => setShowCancelForm(true)}
                className="text-sm font-medium text-red-600 hover:underline"
              >
                Cancel this order
              </button>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-medium uppercase text-slate-400">Cancellation reason</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={2}
                  placeholder="e.g. Out of stock, customer requested"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    onClick={submitCancel}
                    disabled={isBusy}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Confirm cancellation
                  </button>
                  <button
                    onClick={() => setShowCancelForm(false)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
