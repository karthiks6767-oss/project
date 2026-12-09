import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrencyExact } from '../../utils/formatters';

export const VendorInvoiceSubmissionPage: React.FC = () => {
  const { user, purchaseOrders, grns, submitVendorInvoice } = useProcurement();
  const navigate = useNavigate();

  const vendorId = user?.vendorId || 'VND-101';
  const eligiblePOs = useMemo(
    () =>
      purchaseOrders.filter(
        (po) =>
          po.vendorId === vendorId &&
          ['Accepted', 'In Transit', 'Delivered', 'Closed'].includes(po.status)
      ),
    [purchaseOrders, vendorId]
  );

  const [poId, setPoId] = useState(eligiblePOs[0]?.id || '');
  const selectedPO = eligiblePOs.find((p) => p.id === poId) || eligiblePOs[0];
  const matchedGRN = grns.find((g) => g.poId === selectedPO?.id);

  const [invoiceNumber, setInvoiceNumber] = useState(
    `APX-2026-${Math.floor(1200 + Math.random() * 800)}`
  );
  const [billedAmount, setBilledAmount] = useState<number>(selectedPO?.totalAmount || 0);
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [dueDate, setDueDate] = useState('2027-01-05');
  const [notes, setNotes] = useState('');

  const handlePOSelect = (nextPoId: string) => {
    setPoId(nextPoId);
    const po = eligiblePOs.find((p) => p.id === nextPoId);
    if (po) {
      setBilledAmount(po.totalAmount);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO) return;
    submitVendorInvoice({
      poId: selectedPO.id,
      invoiceNumber,
      billedAmount: Number(billedAmount),
      taxAmount: Number(taxAmount),
      dueDate,
      notes,
    });
    navigate('/vendor/invoices');
  };

  const poDelta = selectedPO ? billedAmount - selectedPO.totalAmount : 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 space-y-5"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Submit PO-Backed Invoice
          </h2>
          <p className="text-xs text-slate-500">
            Invoices are automatically validated against the Buyer&apos;s PO and Goods Receipt (3-Way Match).
          </p>
        </div>

        {eligiblePOs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              No eligible purchase orders ready for invoicing
            </p>
            <p className="text-xs text-slate-500">
              Once a Buyer issues a Purchase Order and you accept it in Order Response, it will appear here for invoice submission.
            </p>
            <button
              type="button"
              onClick={() => navigate('/vendor/order-response')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Go to Order Response
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Purchase Order
                </label>
                <select
                  value={selectedPO?.id || ''}
                  onChange={(e) => handlePOSelect(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {eligiblePOs.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.id} — {po.title} ({formatCurrencyExact(po.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vendor Invoice Number
                </label>
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Due Date
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Billed Subtotal (USD)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={billedAmount}
                  onChange={(e) => setBilledAmount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tax Amount (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Billing Notes / Remittance Reference
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional surcharge approval code or delivery manifest reference..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={!selectedPO}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>Submit Invoice to Buyer AP</span>
              </button>
            </div>
          </>
        )}
      </form>

      {/* Automated Pre-Submission 3-Way Match Check */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-4">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Pre-Submission Match Preview
          </h3>
          <p className="text-xs text-slate-500">
            Compare your invoice amount against Buyer records before sending.
          </p>
        </div>

        {!selectedPO ? (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
            Select an accepted Purchase Order to preview 3-way match validation against Buyer PO and Warehouse GRN records.
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between rounded-lg bg-slate-50 p-3">
              <span className="text-slate-600">Contracted PO Total</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrencyExact(selectedPO.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between rounded-lg bg-slate-50 p-3">
              <span className="text-slate-600">Warehouse GRN Value</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {matchedGRN ? formatCurrencyExact(matchedGRN.acceptedValue) : 'Awaiting GRN'}
              </span>
            </div>
            <div className="flex justify-between rounded-lg bg-slate-50 p-3">
              <span className="text-slate-600">Your Invoice Amount</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {formatCurrencyExact(billedAmount)}
              </span>
            </div>

            <div
              className={`rounded-lg border p-3.5 text-xs ${
                poDelta === 0 && matchedGRN
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {!matchedGRN ? (
                <p>
                  Note: Warehouse Goods Receipt has not been logged for {selectedPO.id} yet. Invoice will enter review as <strong>Pending GRN</strong>.
                </p>
              ) : poDelta === 0 ? (
                <p>
                  <strong>Clean 3-Way Match:</strong> Billed total matches both PO and GRN ({matchedGRN.id}). Fast-track approval eligible.
                </p>
              ) : (
                <p>
                  <strong>Variance Warning:</strong> Invoice differs from PO value by{' '}
                  <span className="font-mono font-semibold">{formatCurrencyExact(poDelta)}</span>. Buyer AP will flag for manual review.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
