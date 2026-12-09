import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Clock,
  CreditCard,
  FileWarning,
  PackageCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { VENDOR_PORTAL_MONTHLY_SERIES } from '../../data/sampleData';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const VendorOverviewPage: React.FC = () => {
  const { user, vendors, purchaseOrders, deliveries, invoices, payments, dealRatings } = useProcurement();
  const navigate = useNavigate();

  const vendorId = user?.vendorId || 'VND-101';
  const myVendor = vendors.find((v) => v.id === vendorId) || vendors[0];
  const myPOs = purchaseOrders.filter((po) => po.vendorId === vendorId);
  const myDeliveries = deliveries.filter((d) => d.vendorId === vendorId);
  const myInvoices = invoices.filter((i) => i.vendorId === vendorId);
  const myPayments = payments.filter((p) => p.vendorId === vendorId);
  const myRatings = dealRatings.filter((r) => r.vendorId === vendorId);
  const avgStarRating =
    myRatings.length > 0
      ? myRatings.reduce((s, r) => s + r.overallRating, 0) / myRatings.length
      : 0;

  const newOrders = myPOs.filter((po) => po.status === 'Pending Response').length;
  const ordersAwaitingResponse = newOrders;
  const ordersInProgress = myPOs.filter((po) =>
    ['Accepted', 'In Transit'].includes(po.status)
  ).length;
  const deliveriesInTransit = myDeliveries.filter(
    (d) => d.status === 'In Transit' || d.status === 'Picked Up' || d.status === 'Out for Delivery'
  ).length;
  const invoicesUnderReview = myInvoices.filter((i) =>
    ['Submitted', 'Under Review'].includes(i.status)
  ).length;
  const rejectedInvoices = myInvoices.filter((i) => i.status === 'Rejected').length;
  const pendingPayments = myPayments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const performanceScore = myVendor?.overallScore ?? 0;

  return (
    <div className="space-y-6">
      {/* All 8 Required Vendor Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="New Purchase Orders"
          value={newOrders}
          subtitle="Newly assigned by Buyer"
          icon={ShoppingBag}
          accent="blue"
          onClick={() => navigate('/vendor/purchase-orders')}
        />
        <StatCard
          title="Orders Awaiting Response"
          value={ordersAwaitingResponse}
          subtitle="Requires Accept / Reject action"
          icon={Clock}
          accent="amber"
          onClick={() => navigate('/vendor/order-response')}
        />
        <StatCard
          title="Orders In Progress"
          value={ordersInProgress}
          subtitle="Accepted or active fulfillment"
          icon={PackageCheck}
          accent="purple"
          onClick={() => navigate('/vendor/purchase-orders')}
        />
        <StatCard
          title="Deliveries In Transit"
          value={deliveriesInTransit}
          subtitle="Active carrier shipments"
          icon={Truck}
          accent="blue"
          onClick={() => navigate('/vendor/deliveries')}
        />
        <StatCard
          title="Invoices Under Review"
          value={invoicesUnderReview}
          subtitle="In Buyer 3-way match queue"
          icon={FileWarning}
          accent="amber"
          onClick={() => navigate('/vendor/invoices')}
        />
        <StatCard
          title="Rejected Invoices"
          value={rejectedInvoices}
          subtitle="Action required for resubmission"
          icon={XCircle}
          accent="red"
          onClick={() => navigate('/vendor/invoices')}
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(pendingPayments)}
          subtitle="Scheduled or awaiting release"
          icon={CreditCard}
          accent="purple"
          onClick={() => navigate('/vendor/payments')}
        />
        <StatCard
          title="Current Performance Score"
          value={`${performanceScore}/100`}
          subtitle={
            myRatings.length > 0
              ? `★ ${avgStarRating.toFixed(1)}/5 across ${myRatings.length} deal${myRatings.length === 1 ? '' : 's'}`
              : myVendor
                ? `${myVendor.onTimeRate}% On-Time · ${myVendor.qualityScore}% QA`
                : 'No performance records yet'
          }
          icon={Award}
          accent="emerald"
          onClick={() => navigate('/vendor/performance')}
        />
      </div>

      {/* Vendor Performance Chart & Action Queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                My SLA Score Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                Monthly delivery reliability &amp; invoice accuracy rating
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/vendor/performance')}
              className="text-xs font-semibold text-purple-600 hover:text-purple-700"
            >
              View Breakdown
            </button>
          </div>
          {VENDOR_PORTAL_MONTHLY_SERIES.length === 0 ? (
            <div className="mt-4 flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
              No monthly SLA history recorded yet. Performance metrics populate as purchase orders and deliveries complete.
            </div>
          ) : (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={VENDOR_PORTAL_MONTHLY_SERIES} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vendorOnTime" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[80, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="onTimeRate"
                    name="On-Time Rate %"
                    stroke="#7C3AED"
                    strokeWidth={2.5}
                    fill="url(#vendorOnTime)"
                  />
                  <Area
                    type="monotone"
                    dataKey="invoiceAccuracy"
                    name="Invoice Accuracy %"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Orders &amp; Invoices
              </h2>
              <p className="text-xs text-slate-500">Items needing supplier attention</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/vendor/order-response')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Respond Now
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {myPOs.length === 0 ? (
              <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
                No purchase orders assigned yet. Orders issued by the Buyer will appear here.
              </div>
            ) : (
              myPOs.slice(0, 4).map((po) => (
                <div
                  key={po.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-900">{po.id}</p>
                    <p className="text-sm font-medium text-slate-800 truncate">{po.title}</p>
                    <p className="text-xs text-slate-500">
                      Due {formatDate(po.expectedDeliveryDate)} ·{' '}
                      <span className="font-mono font-medium text-slate-700">
                        {formatCurrency(po.totalAmount)}
                      </span>
                    </p>
                  </div>
                  <StatusBadge status={po.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
