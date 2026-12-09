import React from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MONTHLY_PERFORMANCE_SERIES } from '../../data/sampleData';
import { useProcurement } from '../../services/ProcurementContext';
import { downloadCsv, formatCurrency } from '../../utils/formatters';

const PIE_COLORS = ['#2563EB', '#7C3AED', '#0F172A', '#16A34A', '#D97706', '#0284C7'];

export const ReportsAnalyticsPage: React.FC = () => {
  const { vendors, invoices, purchaseOrders, addToast } = useProcurement();

  const categorySpend = vendors.reduce<Record<string, number>>((acc, v) => {
    acc[v.category] = (acc[v.category] || 0) + v.totalSpend;
    return acc;
  }, {});

  const pieData = Object.entries(categorySpend).map(([name, value]) => ({ name, value }));

  const matchedCount = invoices.filter((i) => i.matchStatus === 'Matched').length;
  const matchRate = invoices.length ? Math.round((matchedCount / invoices.length) * 100) : 100;
  const avgScore = vendors.length
    ? Math.round(vendors.reduce((sum, v) => sum + v.overallScore, 0) / vendors.length)
    : 0;
  const totalCommitted = purchaseOrders.reduce((sum, po) => sum + po.totalAmount, 0);

  const handleExportCsv = () => {
    downloadCsv(
      'vendor-performance-report.csv',
      ['Vendor ID', 'Vendor Name', 'Category', 'On-Time %', 'Quality %', 'Invoice Accuracy %', 'Overall Score', 'YTD Spend'],
      vendors.map((v) => [
        v.id,
        v.name,
        v.category,
        v.onTimeRate,
        v.qualityScore,
        v.invoiceAccuracy,
        v.overallScore,
        v.totalSpend,
      ])
    );
    addToast({
      type: 'success',
      title: 'Analytics report exported',
      description: 'Downloaded vendor-performance-report.csv',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Executive Procurement &amp; AP Analytics
          </h2>
          <p className="text-xs text-slate-500">
            Spend concentration, monthly procurement volume, and automated 3-way match compliance
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Active PO Committed Spend</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(totalCommitted)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {purchaseOrders.length} tracked orders</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">3-Way Match Compliance</p>
          <p className="mt-2 font-display text-2xl font-bold text-blue-600 tabular-nums">
            {matchRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {matchedCount} of {invoices.length} invoices matched cleanly
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Portfolio Vendor Score</p>
          <p className="mt-2 font-display text-2xl font-bold text-purple-600 tabular-nums">
            {avgScore} / 100
          </p>
          <p className="mt-1 text-xs text-slate-500">Weighted supplier composite</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Monthly Procurement Spend Volume
          </h3>
          <p className="text-xs text-slate-500 mb-4">6-month invoiced and committed spend (USD)</p>
          <div className="h-72 w-full">
            {MONTHLY_PERFORMANCE_SERIES.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">No monthly spend history yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Procurement spend volume will populate as purchase orders and invoices are processed.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MONTHLY_PERFORMANCE_SERIES} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(val) => `$${Math.round(val / 1000)}k`}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val ?? 0))}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="spend" name="Monthly Spend" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Spend by Procurement Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">YTD supplier allocation</p>
          {pieData.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">No category spend data yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add vendors to visualize spend distribution by procurement category.
              </p>
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {pieData.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(Number(val ?? 0))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {pieData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span className="truncate text-slate-600">{entry.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
