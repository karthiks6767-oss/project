import React, { useMemo, useState } from 'react';
import { FileSearch } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { ThreeWayMatchCard } from '../../components/ThreeWayMatchCard';
import { Invoice } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrencyExact, formatDate } from '../../utils/formatters';

export const VendorInvoiceHistoryPage: React.FC = () => {
  const { user, invoices } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Invoice | null>(null);

  const vendorId = user?.vendorId || 'VND-101';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices
      .filter((inv) => inv.vendorId === vendorId)
      .filter((inv) => {
        const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
        const matchesSearch =
          !q ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.poId.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });
  }, [invoices, vendorId, search, statusFilter]);

  const columns: TableColumn<Invoice>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      render: (inv) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900">{inv.invoiceNumber}</p>
          <p className="font-mono text-xs text-slate-500">{inv.poId}</p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Submitted / Due',
      render: (inv) => (
        <div>
          <p className="text-slate-800 tabular-nums">{formatDate(inv.submittedDate)}</p>
          <p className="text-xs text-slate-500 tabular-nums">Due {formatDate(inv.dueDate)}</p>
        </div>
      ),
    },
    {
      key: 'billedAmount',
      header: 'Billed Amount',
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
      key: 'details',
      header: 'Details',
      align: 'right',
      render: (inv) => (
        <button
          type="button"
          onClick={() => setSelected(inv)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FileSearch className="h-3.5 w-3.5" />
          <span>Inspect</span>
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
        searchPlaceholder="Search invoice number or PO..."
        filterOptions={['All', 'Under Review', 'Approved', 'Rejected', 'Paid']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Invoice Details · ${selected.invoiceNumber}` : ''}
        subtitle={selected ? `Submitted ${formatDate(selected.submittedDate)} · Status: ${selected.status}` : ''}
        size="xl"
      >
        {selected && (
          <div className="space-y-4">
            <ThreeWayMatchCard invoice={selected} />
            {selected.rejectionReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <p className="font-semibold">Buyer Rejection Feedback</p>
                <p className="mt-1">{selected.rejectionReason}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
