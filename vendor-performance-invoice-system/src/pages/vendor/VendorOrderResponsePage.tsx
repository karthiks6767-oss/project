import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { PurchaseOrder } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const VendorOrderResponsePage: React.FC = () => {
  const { user, purchaseOrders, respondToPurchaseOrder } = useProcurement();
  const vendorId = user?.vendorId || 'VND-101';

  const myPOs = purchaseOrders.filter((po) => po.vendorId === vendorId);
  const pendingPOs = myPOs.filter((po) => po.status === 'Pending Response');
  const respondedPOs = myPOs.filter((po) => po.status !== 'Pending Response');

  const [activePO, setActivePO] = useState<PurchaseOrder | null>(null);
  const [decision, setDecision] = useState<'Accepted' | 'Rejected'>('Accepted');
  const [note, setNote] = useState('');

  const openResponseModal = (po: PurchaseOrder, nextDecision: 'Accepted' | 'Rejected') => {
    setActivePO(po);
    setDecision(nextDecision);
    setNote(
      nextDecision === 'Accepted'
        ? 'Confirmed capacity and delivery schedule per PO terms.'
        : ''
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePO) return;
    respondToPurchaseOrder(activePO.id, decision, note);
    setActivePO(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Purchase Orders Awaiting Response ({pendingPOs.length})
          </h2>
          <p className="text-xs text-slate-500">
            Accepting an order automatically initializes shipment tracking for the Buyer.
          </p>
        </div>

        {pendingPOs.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            All assigned purchase orders have been responded to.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pendingPOs.map((po) => (
              <div
                key={po.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-600">{po.id}</span>
                    <StatusBadge status={po.status} />
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                    {po.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Issued {formatDate(po.issueDate)} · Delivery requested by{' '}
                    <span className="font-medium text-slate-800">{formatDate(po.expectedDeliveryDate)}</span>
                  </p>
                  <p className="mt-3 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatCurrency(po.totalAmount)}
                  </p>
                  {po.notes && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                      {po.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openResponseModal(po, 'Accepted')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Accept Order</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openResponseModal(po, 'Rejected')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject Order</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
          Response History
        </h3>
        <div className="space-y-2.5">
          {respondedPOs.map((po) => (
            <div
              key={po.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">
                  <span className="font-mono text-xs text-slate-500 mr-2">{po.id}</span>
                  {po.title}
                </p>
                {po.vendorResponseNote && (
                  <p className="mt-0.5 text-xs text-slate-500">{po.vendorResponseNote}</p>
                )}
              </div>
              <StatusBadge status={po.status} />
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(activePO)}
        onClose={() => setActivePO(null)}
        title={activePO ? `${decision === 'Accepted' ? 'Accept' : 'Reject'} Purchase Order · ${activePO.id}` : ''}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {decision === 'Accepted' ? 'Fulfillment Confirmation Note' : 'Reason for Rejection'}
            </label>
            <textarea
              rows={3}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                decision === 'Accepted'
                  ? 'Confirm lead time or dock schedule...'
                  : 'Specify capacity conflict, pricing mismatch, or lead-time constraint...'
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActivePO(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                decision === 'Accepted'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              Confirm {decision}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
