import React from 'react';
import { Invoice } from '../data/types';
import { formatCurrencyExact } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface ThreeWayMatchCardProps {
  invoice: Invoice;
}

export const ThreeWayMatchCard: React.FC<ThreeWayMatchCardProps> = ({ invoice }) => {
  const poVsInvoiceDelta = invoice.billedAmount - invoice.poAmount;
  const grnVsInvoiceDelta = invoice.grnId ? invoice.billedAmount - invoice.grnAmount : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-slate-900">
            3-Way Match Verification
          </p>
          <p className="text-xs text-slate-500">
            PO {invoice.poId} · {invoice.grnId ? `GRN ${invoice.grnId}` : 'Awaiting GRN'} · Invoice {invoice.invoiceNumber}
          </p>
        </div>
        <StatusBadge status={invoice.matchStatus} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-xs font-medium text-slate-500">1. Purchase Order Value</p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {formatCurrencyExact(invoice.poAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Contracted PO baseline</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-xs font-medium text-slate-500">2. Goods Receipt Accepted</p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {invoice.grnId ? formatCurrencyExact(invoice.grnAmount) : 'Pending'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {invoice.grnId ? `Verified via ${invoice.grnId}` : 'Inspection not logged yet'}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-xs font-medium text-slate-500">3. Invoice Billed Total</p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {formatCurrencyExact(invoice.billedAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PO variance:{' '}
            <span
              className={`font-mono font-medium tabular-nums ${
                poVsInvoiceDelta === 0 ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {poVsInvoiceDelta >= 0 ? '+' : ''}
              {formatCurrencyExact(poVsInvoiceDelta)}
            </span>
          </p>
        </div>
      </div>

      {invoice.grnId && grnVsInvoiceDelta !== 0 && (
        <p className="mt-3 text-xs font-medium text-amber-800">
          Variance Alert: Billed amount differs from Goods Receipt accepted value by{' '}
          <span className="font-mono tabular-nums">{formatCurrencyExact(Math.abs(grnVsInvoiceDelta))}</span>.
        </p>
      )}
    </div>
  );
};
