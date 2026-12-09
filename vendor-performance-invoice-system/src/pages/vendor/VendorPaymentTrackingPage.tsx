import React, { useMemo, useState } from 'react';
import { Clock, CreditCard, DollarSign } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PaymentRecord } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatCurrencyExact, formatDate } from '../../utils/formatters';

export const VendorPaymentTrackingPage: React.FC = () => {
  const { user, payments } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const vendorId = user?.vendorId || 'VND-101';
  const myPayments = useMemo(
    () => payments.filter((p) => p.vendorId === vendorId),
    [payments, vendorId]
  );

  const pendingAmount = myPayments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const settledAmount = myPayments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myPayments.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchesSearch =
        !q ||
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.poId.toLowerCase().includes(q) ||
        p.referenceCode.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [myPayments, search, statusFilter]);

  const columns: TableColumn<PaymentRecord>[] = [
    {
      key: 'invoice',
      header: 'Invoice / PO',
      render: (p) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900">{p.invoiceNumber}</p>
          <p className="font-mono text-xs text-slate-500">{p.poId}</p>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Payment Method & Ref',
      render: (p) => (
        <div>
          <p className="text-slate-800">{p.method}</p>
          <p className="font-mono text-xs text-slate-500">{p.referenceCode}</p>
        </div>
      ),
    },
    {
      key: 'dueDate',
      header: 'Due Date / Settlement',
      render: (p) => (
        <div>
          <p className="text-slate-800 tabular-nums">Due {formatDate(p.dueDate)}</p>
          {p.paidDate && (
            <p className="text-xs text-emerald-700 tabular-nums">Settled {formatDate(p.paidDate)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Payout Amount',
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
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pending Payouts"
          value={formatCurrency(pendingAmount)}
          subtitle="Approved & scheduled for release"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Received Payouts"
          value={formatCurrency(settledAmount)}
          subtitle="Settled to corporate bank account"
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="Tracked Remittances"
          value={myPayments.length}
          subtitle="ACH & Wire transactions"
          icon={CreditCard}
          accent="blue"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(p) => p.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice #, PO #, or reference..."
        filterOptions={['All', 'Scheduled', 'Overdue', 'Paid']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />
    </div>
  );
};
