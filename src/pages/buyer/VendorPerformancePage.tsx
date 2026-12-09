import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DataTable, TableColumn } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';
import { Vendor } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';

export const VendorPerformancePage: React.FC = () => {
  const { vendors } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const chartData = useMemo(
    () =>
      vendors.map((v) => ({
        name: v.name.split(' ')[0],
        onTimeRate: v.onTimeRate,
        qualityScore: v.qualityScore,
        invoiceAccuracy: v.invoiceAccuracy,
      })),
    [vendors]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...vendors]
      .sort((a, b) => b.overallScore - a.overallScore)
      .filter((v) => {
        const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
        const matchesSearch =
          !q ||
          v.name.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });
  }, [vendors, search, statusFilter]);

  const columns: TableColumn<Vendor>[] = [
    {
      key: 'vendor',
      header: 'Vendor',
      render: (v) => (
        <div>
          <p className="font-semibold text-slate-900">{v.name}</p>
          <p className="text-xs text-slate-500">{v.category}</p>
        </div>
      ),
    },
    {
      key: 'onTime',
      header: 'On-Time Delivery',
      align: 'right',
      render: (v) => <span className="font-mono tabular-nums">{v.onTimeRate}%</span>,
    },
    {
      key: 'quality',
      header: 'QA Pass Rate',
      align: 'right',
      render: (v) => <span className="font-mono tabular-nums">{v.qualityScore}%</span>,
    },
    {
      key: 'accuracy',
      header: 'Invoice Accuracy',
      align: 'right',
      render: (v) => <span className="font-mono tabular-nums">{v.invoiceAccuracy}%</span>,
    },
    {
      key: 'overall',
      header: 'Composite Score',
      align: 'right',
      render: (v) => (
        <span className="font-mono font-bold text-blue-700 tabular-nums">
          {v.overallScore}/100
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Standing',
      render: (v) => <StatusBadge status={v.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Supplier SLA Comparison
          </h2>
          <p className="text-xs text-slate-500">
            Side-by-side vendor reliability across On-Time Delivery, QA Inspection, and 3-Way Match Accuracy
          </p>
        </div>
        <div className="mt-4 h-72 w-full">
          {chartData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">No vendor scorecard data yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add vendors in Vendor Management to compare SLA delivery, quality, and invoice accuracy scores.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="onTimeRate" name="On-Time %" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="qualityScore" name="Quality %" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                <Bar dataKey="invoiceAccuracy" name="Invoice Accuracy %" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(v) => v.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search vendor scorecard..."
        filterOptions={['All', 'Active', 'Under Review', 'Suspended']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />
    </div>
  );
};
