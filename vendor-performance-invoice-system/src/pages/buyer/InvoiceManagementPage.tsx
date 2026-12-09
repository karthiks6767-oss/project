import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSearch, XCircle } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { ThreeWayMatchCard } from '../../components/ThreeWayMatchCard';
import { Invoice } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrencyExact, formatDate } from '../../utils/formatters';

export const InvoiceManagementPage: React.FC = () => {
  const { invoices, reviewInvoice } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
      const matchesSearch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.poId.toLowerCase().includes(q) ||
        inv.vendorName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [invoices, search, statusFilter]);

  const openReviewModal = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setRejectionReason('');
    setShowRejectInput(false);
  };

  const handleApprove = () => {
    if (!selectedInvoice) return;
    reviewInvoice(selectedInvoice.id, 'Approved');
    setSelectedInvoice(null);
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !rejectionReason.trim()) return;
    reviewInvoice(selectedInvoice.id, 'Rejected', rejectionReason.trim());
    setSelectedInvoice(null);
  };

  const columns: TableColumn<Invoice>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice / PO',
      render: (inv) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {inv.invoiceNumber}
          </p>
          <p className="font-mono text-xs text-slate-500">
            {inv.poId} · {inv.grnId || 'No GRN'}
          </p>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor',
      render: (inv) => (
        <div>
          <p className="font-medium text-slate-900">{inv.vendorName}</p>
          <p className="text-xs text-slate-500">Due {formatDate(inv.dueDate)}</p>
        </div>
      ),
    },
    {
      key: 'poAmount',
      header: 'PO / GRN Value',
      align: 'right',
      render: (inv) => (
        <div className="font-mono text-xs tabular-nums">
          <p className="text-slate-900">PO: {formatCurrencyExact(inv.poAmount)}</p>
          <p className="text-slate-500">
            GRN: {inv.grnId ? formatCurrencyExact(inv.grnAmount) : 'Pending'}
          </p>
        </div>
      ),
    },
    {
      key: 'billedAmount',
      header: 'Billed Total',
      align: 'right',
      render: (inv) => (
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {formatCurrencyExact(inv.billedAmount)}
        </span>
      ),
    },
    {
      key: 'matchStatus',
      header: '3-Way Match',
      render: (inv) => <StatusBadge status={inv.matchStatus} />,
    },
    {
      key: 'status',
      header: 'Approval Status',
      render: (inv) => <StatusBadge status={inv.status} />,
    },
    {
      key: 'action',
      header: 'Inspect',
      align: 'right',
      render: (inv) => (
        <button
          type="button"
          onClick={() => openReviewModal(inv)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <FileSearch className="h-3.5 w-3.5" />
          <span>3-Way Match</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(inv) => inv.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice #, PO #, or vendor..."
        filterOptions={['All', 'Under Review', 'Approved', 'Rejected', 'Paid']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      <Modal
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice ? `Invoice Review · ${selectedInvoice.invoiceNumber}` : ''}
        subtitle={
          selectedInvoice
            ? `${selectedInvoice.vendorName} · Submitted ${formatDate(selectedInvoice.submittedDate)}`
            : ''
        }
        size="xl"
      >
        {selectedInvoice && (
          <div className="space-y-5">
            <ThreeWayMatchCard invoice={selectedInvoice} />

            {selectedInvoice.notes && (
              <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Notes: </span>
                {selectedInvoice.notes}
              </div>
            )}

            {selectedInvoice.rejectionReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                <span className="font-semibold">Rejection Reason: </span>
                {selectedInvoice.rejectionReason}
              </div>
            )}

            {['Submitted', 'Under Review'].includes(selectedInvoice.status) && !showRejectInput && (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRejectInput(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Reject Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve for Payment</span>
                </button>
              </div>
            )}

            {showRejectInput && (
              <form onSubmit={handleReject} className="space-y-3 border-t border-slate-200 pt-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Rejection Reason (sent to Vendor Portal)
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain quantity or price discrepancy against PO / GRN..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
                />
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowRejectInput(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
