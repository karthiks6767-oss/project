import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileWarning,
  ShoppingCart,
  Truck,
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
import { MONTHLY_PERFORMANCE_SERIES } from '../../data/sampleData';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const BuyerOverviewPage: React.FC = () => {
  const { vendors, purchaseOrders, deliveries, invoices, payments, updateVendor } = useProcurement();
  const navigate = useNavigate();

  const totalVendors = vendors.length;
  const activePOs = purchaseOrders.filter((p) =>
    ['Pending Response', 'Accepted', 'In Transit'].includes(p.status)
  ).length;
  const pendingDeliveries = deliveries.filter((d) => d.status !== 'Delivered').length;
  const invoicesAwaitingApproval = invoices.filter((i) =>
    ['Submitted', 'Under Review'].includes(i.status)
  ).length;
  const totalOutstandingPayments = payments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const recentPOs = purchaseOrders.slice(0, 5);
  const recentInvoices = invoices.slice(0, 5);
  const deliveryAlerts = deliveries.filter(
    (d) => d.status === 'Delayed' || d.status === 'In Transit' || d.status === 'Scheduled'
  );

  return (
    <div className="space-y-6">
      {/* 5 Required Buyer Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Vendors"
          value={totalVendors}
          subtitle={`${vendors.filter((v) => v.status === 'Active').length} active partners`}
          icon={Building2}
          accent="blue"
          onClick={() => navigate('/buyer/vendors')}
        />
        <StatCard
          title="Active Purchase Orders"
          value={activePOs}
          subtitle="Open or in fulfillment"
          icon={ShoppingCart}
          accent="purple"
          onClick={() => navigate('/buyer/purchase-orders')}
        />
        <StatCard
          title="Pending Deliveries"
          value={pendingDeliveries}
          subtitle={`${deliveries.filter((d) => d.status === 'Delayed').length} delayed shipment`}
          icon={Truck}
          accent="amber"
          onClick={() => navigate('/buyer/deliveries')}
        />
        <StatCard
          title="Invoices Awaiting Approval"
          value={invoicesAwaitingApproval}
          subtitle="Pending 3-way sign-off"
          icon={FileWarning}
          accent="blue"
          onClick={() => navigate('/buyer/invoices')}
        />
        <StatCard
          title="Total Outstanding Payments"
          value={formatCurrency(totalOutstandingPayments)}
          subtitle={`${payments.filter((p) => p.status === 'Overdue').length} overdue payout`}
          icon={CreditCard}
          accent="red"
          onClick={() => navigate('/buyer/payments')}
        />
      </div>

      {/* Vendor Performance Chart & Delivery Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Vendor Performance Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                6-month supplier SLA average across On-Time Delivery, Quality &amp; Invoice Accuracy
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/buyer/performance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>Full Scorecards</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 h-72 w-full">
            {MONTHLY_PERFORMANCE_SERIES.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">No vendor performance history yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Add vendors and complete purchase orders to track SLA performance trends.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={MONTHLY_PERFORMANCE_SERIES} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="buyerOnTime" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="buyerAccuracy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[75, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="onTimeRate"
                    name="On-Time Delivery %"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#buyerOnTime)"
                  />
                  <Area
                    type="monotone"
                    dataKey="invoiceAccuracy"
                    name="Invoice Match Accuracy %"
                    stroke="#7C3AED"
                    strokeWidth={2.5}
                    fill="url(#buyerAccuracy)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Delivery Alerts Panel */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Delivery Alerts
              </h2>
              <p className="text-xs text-slate-500">Live transit exceptions &amp; arrivals</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/buyer/deliveries')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Track All
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {deliveryAlerts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                All active shipments are operating on schedule.
              </p>
            ) : (
              deliveryAlerts.map((del) => (
                <div
                  key={del.id}
                  className="rounded-lg border border-slate-200 p-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {del.poId}
                    </span>
                    <StatusBadge status={del.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-slate-800">{del.vendorName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {del.carrier} · ETA {formatDate(del.estimatedArrival)}
                  </p>
                  {del.delayReason && (
                    <div className="mt-2 flex items-start gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{del.delayReason}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Purchase Orders & Recent Invoice Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Purchase Orders
              </h2>
              <p className="text-xs text-slate-500">Latest procurement dispatches</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/buyer/purchase-orders')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage POs
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">PO Number</th>
                  <th className="px-5 py-3">Vendor</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentPOs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                      No purchase orders created yet.
                    </td>
                  </tr>
                ) : (
                  recentPOs.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {po.id}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        <p className="font-medium text-slate-900 truncate max-w-[180px]">{po.vendorName}</p>
                        <p className="text-xs text-slate-500 truncate max-w-[180px]">{po.title}</p>
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(po.totalAmount)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={po.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Invoice Activity
              </h2>
              <p className="text-xs text-slate-500">3-way match verification &amp; approvals</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/buyer/invoices')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Review Invoices
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Vendor</th>
                  <th className="px-5 py-3 text-right">Billed</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                      No invoice activity recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {inv.invoiceNumber}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">{inv.poId}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        <p className="font-medium text-slate-900 truncate max-w-[170px]">{inv.vendorName}</p>
                        <p className="text-xs text-slate-500">{inv.matchStatus}</p>
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.billedAmount)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Registered Vendors & Pending Approvals */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Registered Vendors &amp; Approvals
            </h2>
            <p className="text-xs text-slate-500">
              Suppliers registered through the Vendor Portal automatically appear here for management
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/buyer/vendors')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage All Vendors
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Vendor</th>
                <th className="px-5 py-3">Primary Contact</th>
                <th className="px-5 py-3">Category &amp; Terms</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {vendors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                    No vendors registered yet. Registered vendor profiles will appear here automatically.
                  </td>
                </tr>
              ) : (
                vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{v.name}</p>
                      <p className="font-mono text-xs text-slate-500">{v.id}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-slate-800">{v.contactName}</p>
                      <p className="text-xs text-slate-500">{v.email}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      <p>{v.category}</p>
                      <p className="font-mono text-slate-500">{v.paymentTerms}</p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      {v.status === 'Under Review' ? (
                        <button
                          type="button"
                          onClick={() => updateVendor(v.id, { status: 'Active' })}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate('/buyer/vendors')}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Manage
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
