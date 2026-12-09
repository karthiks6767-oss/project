import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, MessageSquareText, Star } from 'lucide-react';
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
import { Modal } from '../../components/Modal';
import { StarDisplay, StarPicker } from '../../components/StarRating';
import { StatusBadge } from '../../components/StatusBadge';
import { PurchaseOrder, Vendor } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const VendorPerformancePage: React.FC = () => {
  const { vendors, purchaseOrders, dealRatings, submitDealRating } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [ratingTargetPO, setRatingTargetPO] = useState<PurchaseOrder | null>(null);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [pricingRating, setPricingRating] = useState(5);
  const [wouldRehire, setWouldRehire] = useState(true);
  const [comment, setComment] = useState('');

  const completedDeals = useMemo(
    () =>
      purchaseOrders.filter((po) => po.status === 'Closed' || po.status === 'Delivered'),
    [purchaseOrders]
  );

  const vendorRatingStats = useMemo(() => {
    const map = new Map<string, { avg: number; count: number }>();
    for (const v of vendors) {
      const ratings = dealRatings.filter((r) => r.vendorId === v.id);
      if (ratings.length > 0) {
        const avg =
          ratings.reduce((sum, r) => sum + r.overallRating, 0) / ratings.length;
        map.set(v.id, { avg: Number(avg.toFixed(1)), count: ratings.length });
      }
    }
    return map;
  }, [vendors, dealRatings]);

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

  const openRatingModal = (po: PurchaseOrder) => {
    const existing = dealRatings.find((r) => r.poId === po.id);
    setRatingTargetPO(po);
    setDeliveryRating(existing?.deliveryRating ?? 5);
    setQualityRating(existing?.qualityRating ?? 5);
    setCommunicationRating(existing?.communicationRating ?? 5);
    setPricingRating(existing?.pricingRating ?? 5);
    setWouldRehire(existing?.wouldRehire ?? true);
    setComment(existing?.comment ?? '');
  };

  const handleSaveRating = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTargetPO) return;
    submitDealRating({
      poId: ratingTargetPO.id,
      deliveryRating,
      qualityRating,
      communicationRating,
      pricingRating,
      wouldRehire,
      comment,
    });
    setRatingTargetPO(null);
  };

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
      key: 'dealRating',
      header: 'Deal Rating',
      render: (v) => {
        const stats = vendorRatingStats.get(v.id);
        return stats ? (
          <div className="flex items-center gap-1.5">
            <StarDisplay rating={stats.avg} size="sm" />
            <span className="text-xs text-slate-400">({stats.count})</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Not rated</span>
        );
      },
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
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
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

      {/* Post-Deal Vendor Ratings Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Post-Deal Vendor Ratings
            </h2>
            <p className="text-xs text-slate-500">
              Submit a 5-star vendor rating once a Purchase Order is delivered or settled. Ratings sync directly to the Vendor&apos;s Performance Overview.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            <Award className="h-3.5 w-3.5" />
            <span>{dealRatings.length} Rated Deal{dealRatings.length === 1 ? '' : 's'}</span>
          </span>
        </div>

        {completedDeals.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
            No completed or delivered deals available to rate yet. Once a Purchase Order is delivered or payment is settled, you can rate the vendor here.
          </div>
        ) : (
          <div className="space-y-3">
            {completedDeals.map((po) => {
              const existing = dealRatings.find((r) => r.poId === po.id);
              return (
                <div
                  key={po.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600">{po.id}</span>
                      <StatusBadge status={po.status} />
                      {existing && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Rated {formatDate(existing.ratedDate)}</span>
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-slate-900">
                      {po.title} · <span className="text-slate-600">{po.vendorName}</span>
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Deal Value: <span className="font-mono font-semibold text-slate-800">{formatCurrency(po.totalAmount)}</span> · Target Date {formatDate(po.expectedDeliveryDate)}
                    </p>
                    {existing ? (
                      <div className="pt-1 flex flex-wrap items-center gap-3">
                        <StarDisplay rating={existing.overallRating} size="sm" />
                        {existing.comment && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                            <MessageSquareText className="h-3.5 w-3.5 text-slate-400" />
                            <span>&ldquo;{existing.comment}&rdquo;</span>
                          </span>
                        )}
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => openRatingModal(po)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      existing
                        ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                    <span>{existing ? 'Update Deal Rating' : 'Rate Vendor After Deal'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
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

      <Modal
        open={Boolean(ratingTargetPO)}
        onClose={() => setRatingTargetPO(null)}
        title={ratingTargetPO ? `Rate Vendor After Deal · ${ratingTargetPO.id}` : ''}
        subtitle={
          ratingTargetPO
            ? `${ratingTargetPO.vendorName} · ${ratingTargetPO.title} (${formatCurrency(ratingTargetPO.totalAmount)})`
            : ''
        }
        size="md"
      >
        <form onSubmit={handleSaveRating} className="space-y-4">
          <div className="space-y-2.5">
            <StarPicker
              label="Delivery Timeliness"
              value={deliveryRating}
              onChange={setDeliveryRating}
            />
            <StarPicker
              label="Product / Service Quality"
              value={qualityRating}
              onChange={setQualityRating}
            />
            <StarPicker
              label="Communication & Updates"
              value={communicationRating}
              onChange={setCommunicationRating}
            />
            <StarPicker
              label="Pricing & Value"
              value={pricingRating}
              onChange={setPricingRating}
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={wouldRehire}
              onChange={(e) => setWouldRehire(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span>Would partner with this vendor again on future orders</span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Post-Deal Feedback Summary
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Summarize shipment condition, SLA adherence, and billing accuracy..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="text-xs text-slate-500">
              Computed Overall:{' '}
              <span className="font-mono font-bold text-slate-900">
                {((deliveryRating + qualityRating + communicationRating + pricingRating) / 4).toFixed(1)} / 5.0 ★
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRatingTargetPO(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Submit Deal Rating
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
