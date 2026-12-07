import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, DollarSign, Clock } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PaymentRecord } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatCurrencyExact, formatDate } from '../../utils/formatters';

export const PaymentManagementPage: React.FC = () => {
  const { payments, markPaymentPaid } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payTarget, setPayTarget] = useState<PaymentRecord | null>(null);
  const [method, setMethod] = useState<PaymentRecord['method']>('ACH Transfer');
  const [referenceCode, setReferenceCode] = useState('');

  const totalPending = payments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalOverdue = payments
    .filter((p) => p.status === 'Overdue')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalSettled = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchesSearch =
        !q ||
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.vendorName.toLowerCase().includes(q) ||
        p.referenceCode.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [payments, search, statusFilter]);

  const openSettleModal = (payment: PaymentRecord) => {
    setPayTarget(payment);
    setMethod(payment.method);
    setReferenceCode(`SETTLE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`);
  };

  const handleSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    markPaymentPaid(payTarget.id, method, referenceCode);
    setPayTarget(null);
  };

  const columns: TableColumn<PaymentRecord>[] = [
    {
      key: 'id',
      header: 'Payment / Invoice',
      render: (p) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">{p.id}</p>
          <p className="font-mono text-xs text-slate-500">{p.invoiceNumber}</p>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor',
      render: (p) => (
        <div>
          <p className="font-medium text-slate-900">{p.vendorName}</p>
          <p className="text-xs text-slate-500">
            {p.method} · <span className="font-mono">{p.referenceCode}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'dueDate',
      header: 'Due / Paid Date',
      render: (p) => (
        <div>
          <p className="text-slate-800 tabular-nums">Due {formatDate(p.dueDate)}</p>
          {p.paidDate && (
            <p className="text-xs text-emerald-700 tabular-nums">Paid {formatDate(p.paidDate)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (p) => (
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {formatCurrencyExact(p.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'action',
      header: 'Settlement',
      align: 'right',
      render: (p) =>
        p.status !== 'Paid' ? (
          <button
            type="button"
            onClick={() => openSettleModal(p)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Release Payment</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-400">Settled</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pending Disbursements"
          value={formatCurrency(totalPending)}
          subtitle="Approved invoices awaiting release"
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title="Overdue Balance"
          value={formatCurrency(totalOverdue)}
          subtitle="Requires immediate treasury action"
          icon={CreditCard}
          accent="red"
        />
        <StatCard
          title="Settled This Cycle"
          value={formatCurrency(totalSettled)}
          subtitle="Completed vendor payouts"
          icon={DollarSign}
          accent="emerald"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(p) => p.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search payment, invoice #, or vendor..."
        filterOptions={['All', 'Scheduled', 'Overdue', 'Paid']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={payTarget ? `Release Payment · ${payTarget.invoiceNumber}` : ''}
        subtitle={payTarget ? `${payTarget.vendorName} · ${formatCurrencyExact(payTarget.amount)}` : ''}
        size="md"
      >
        <form onSubmit={handleSettle} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentRecord['method'])}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="ACH Transfer">ACH Transfer</option>
              <option value="Wire Transfer">Wire Transfer</option>
              <option value="Corporate Card">Corporate Card</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Treasury Reference Code</label>
            <input
              type="text"
              required
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Confirm Settlement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
