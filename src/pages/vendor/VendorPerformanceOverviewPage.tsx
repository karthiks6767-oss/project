import React, { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  MessageSquareText,
  Star,
  ThumbsUp,
  Truck,
} from 'lucide-react';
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
import { StarDisplay } from '../../components/StarRating';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { VENDOR_PORTAL_MONTHLY_SERIES } from '../../data/sampleData';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const VendorPerformanceOverviewPage: React.FC = () => {
  const { user, vendors, purchaseOrders, dealRatings } = useProcurement();
  const vendorId = user?.vendorId || 'VND-101';
  const vendor = vendors.find((v) => v.id === vendorId);

  const myCompletedDeals = useMemo(
    () =>
      purchaseOrders.filter(
        (po) =>
          po.vendorId === vendorId &&
          (po.status === 'Closed' || po.status === 'Delivered')
      ),
    [purchaseOrders, vendorId]
  );

  const myRatings = useMemo(
    () => dealRatings.filter((r) => r.vendorId === vendorId),
    [dealRatings, vendorId]
  );

  const ratingAverages = useMemo(() => {
    if (myRatings.length === 0) {
      return {
        overall: 0,
        delivery: 0,
        quality: 0,
        communication: 0,
        pricing: 0,
        rehireRate: 0,
      };
    }
    const count = myRatings.length;
    return {
      overall: myRatings.reduce((s, r) => s + r.overallRating, 0) / count,
      delivery: myRatings.reduce((s, r) => s + r.deliveryRating, 0) / count,
      quality: myRatings.reduce((s, r) => s + r.qualityRating, 0) / count,
      communication: myRatings.reduce((s, r) => s + r.communicationRating, 0) / count,
      pricing: myRatings.reduce((s, r) => s + r.pricingRating, 0) / count,
      rehireRate: Math.round(
        (myRatings.filter((r) => r.wouldRehire).length / count) * 100
      ),
    };
  }, [myRatings]);

  const chartSeries = useMemo(() => {
    if (VENDOR_PORTAL_MONTHLY_SERIES.length > 0) {
      return VENDOR_PORTAL_MONTHLY_SERIES.map((pt) => ({
        label: pt.month,
        onTimeRate: pt.onTimeRate,
        qualityScore: pt.qualityScore,
        invoiceAccuracy: pt.invoiceAccuracy,
      }));
    }
    return [...myRatings]
      .reverse()
      .map((r) => ({
        label: r.poId,
        onTimeRate: r.deliveryRating * 20,
        qualityScore: r.qualityRating * 20,
        invoiceAccuracy: Math.round(r.overallRating * 20),
      }));
  }, [myRatings]);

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
          title="Post-Deal Star Rating"
          value={myRatings.length > 0 ? `${ratingAverages.overall.toFixed(1)} / 5.0` : '0.0 / 5.0'}
          subtitle={
            myRatings.length > 0
              ? `Across ${myRatings.length} rated deal${myRatings.length === 1 ? '' : 's'}`
              : 'Awaiting completed deal ratings'
          }
          icon={Star}
          accent="amber"
        />
        <StatCard
          title="On-Time Delivery Rate"
          value={`${onTimeRate}%`}
          subtitle="Target SLA: >= 92%"
          icon={Truck}
          accent="blue"
        />
        <StatCard
          title="Quality & Billing Accuracy"
          value={`${qualityScore}% · ${invoiceAccuracy}%`}
          subtitle="QA Inspection · 3-Way Match"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Post-Deal Rating Summary & Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Vendor Rating After Deals
              </h2>
              <p className="text-xs text-slate-500">
                Verified Buyer evaluations recorded upon deal completion
              </p>
            </div>
            {myRatings.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{ratingAverages.rehireRate}% Re-hire</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
            <div>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {ratingAverages.overall.toFixed(1)}
              </p>
              <p className="text-xs text-slate-500">out of 5.0</p>
            </div>
            <div className="space-y-1">
              <StarDisplay rating={ratingAverages.overall} size="md" showNumeric={false} />
              <p className="text-xs text-slate-600">
                Based on {myRatings.length} completed deal review{myRatings.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Delivery Timeliness', score: ratingAverages.delivery },
              { label: 'Product / Service Quality', score: ratingAverages.quality },
              { label: 'Communication & Updates', score: ratingAverages.communication },
              { label: 'Pricing & Value', score: ratingAverages.pricing },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {item.score.toFixed(1)} / 5.0
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300"
                    style={{ width: `${(item.score / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Completed Deals & Post-Deal Buyer Reviews */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Completed Deals &amp; Post-Deal Ratings
              </h2>
              <p className="text-xs text-slate-500">
                Deal-by-deal Buyer ratings and review feedback after order settlement
              </p>
            </div>
            <FileCheck2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>

          {myCompletedDeals.length === 0 && myRatings.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center text-sm text-slate-500">
              No completed deals or post-deal vendor ratings yet. Once a Purchase Order is delivered or settled and rated by the Buyer, your deal ratings will appear here.
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {myCompletedDeals.map((po) => {
                const rating = myRatings.find((r) => r.poId === po.id);
                return (
                  <div
                    key={po.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          {po.id}
                        </span>
                        <StatusBadge status={po.status} />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(po.totalAmount)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">{po.title}</p>

                    {rating ? (
                      <div className="rounded-lg bg-slate-50 p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <StarDisplay rating={rating.overallRating} size="sm" />
                          <span className="text-xs text-slate-500">
                            Rated by {rating.ratedBy} · {formatDate(rating.ratedDate)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 font-mono">
                          <span>Delivery: {rating.deliveryRating}/5</span>
                          <span>Quality: {rating.qualityRating}/5</span>
                          <span>Comm: {rating.communicationRating}/5</span>
                          <span>Price: {rating.pricingRating}/5</span>
                        </div>
                        {rating.comment && (
                          <p className="flex items-start gap-1.5 text-xs text-slate-700 pt-1">
                            <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>&ldquo;{rating.comment}&rdquo;</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Deal completed — awaiting Buyer post-deal star rating.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Scorecard & Post-Deal Rating Trajectory */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Performance Scorecard &amp; Deal Rating History
          </h2>
          <p className="text-xs text-slate-500">
            Progression across delivery timeliness, quality rating, and overall deal score (0–100%)
          </p>
        </div>

        {chartSeries.length === 0 ? (
          <div className="mt-4 flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500">
            No historical scorecard trend data recorded yet. Deal ratings and SLA history populate this chart as deals complete.
          </div>
        ) : (
          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries} margin={{ top: 10, right: 20, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
                  name="Overall / Accuracy %"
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
