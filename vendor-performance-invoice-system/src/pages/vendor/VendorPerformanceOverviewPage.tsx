import React from 'react';
import { Award, CheckCircle2, FileCheck2, Truck } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/StatCard';
import { VENDOR_PORTAL_MONTHLY_SERIES } from '../../data/sampleData';
import { useProcurement } from '../../services/ProcurementContext';

export const VendorPerformanceOverviewPage: React.FC = () => {
  const { user, vendors } = useProcurement();
  const vendor = vendors.find((v) => v.id === (user?.vendorId || 'VND-101'));

  const overallScore = vendor?.overallScore ?? 0;
  const onTimeRate = vendor?.onTimeRate ?? 0;
  const qualityScore = vendor?.qualityScore ?? 0;
  const invoiceAccuracy = vendor?.invoiceAccuracy ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Overall Partner Score"
          value={`${overallScore}/100`}
          subtitle={vendor ? 'Active Supplier Standing' : 'No vendor scorecard yet'}
          icon={Award}
          accent="purple"
        />
        <StatCard
          title="On-Time Delivery Rate"
          value={`${onTimeRate}%`}
          subtitle="Target SLA: >= 92%"
          icon={Truck}
          accent="blue"
        />
        <StatCard
          title="Quality Inspection Pass"
          value={`${qualityScore}%`}
          subtitle="Based on Buyer GRN logs"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Invoice Match Accuracy"
          value={`${invoiceAccuracy}%`}
          subtitle="Clean 3-way match rate"
          icon={FileCheck2}
          accent="blue"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            6-Month Performance Scorecard History
          </h2>
          <p className="text-xs text-slate-500">
            Monthly progression across delivery timeliness, quality inspection, and billing accuracy
          </p>
        </div>

        {VENDOR_PORTAL_MONTHLY_SERIES.length === 0 ? (
          <div className="mt-4 flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
            No historical scorecard trend data recorded yet. Monthly performance points appear once orders and inspections are logged.
          </div>
        ) : (
          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={VENDOR_PORTAL_MONTHLY_SERIES} margin={{ top: 10, right: 20, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="onTimeRate"
                  name="On-Time Delivery %"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="qualityScore"
                  name="Quality Score %"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="invoiceAccuracy"
                  name="Invoice Accuracy %"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
