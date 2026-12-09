import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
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
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { VENDOR_BACKGROUND_PROFILES } from '../../data/sampleData';
import { PriorClientDelivery, VendorBackgroundProfile } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

const VENDOR_PROFILES_STORAGE_KEY = 'vpims_vendor_profiles_v1';

function loadSavedProfiles(): VendorBackgroundProfile[] {
  try {
    const raw = localStorage.getItem(VENDOR_PROFILES_STORAGE_KEY);
    if (!raw) return [...VENDOR_BACKGROUND_PROFILES];
    const parsed = JSON.parse(raw) as VendorBackgroundProfile[];
    return Array.isArray(parsed) ? parsed : [...VENDOR_BACKGROUND_PROFILES];
  } catch {
    return [...VENDOR_BACKGROUND_PROFILES];
  }
}

export const VendorComparisonPage: React.FC = () => {
  const { vendors, addToast } = useProcurement();
  const [customProfiles, setCustomProfiles] = useState<VendorBackgroundProfile[]>(loadSavedProfiles);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [vendorAId, setVendorAId] = useState<string>('');
  const [vendorBId, setVendorBId] = useState<string>('');
  const [activeBackgroundId, setActiveBackgroundId] = useState<string>('');

  // Modal states for adding vendor evaluation profile or prior client delivery
  const [addProfileOpen, setAddProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    vendorName: '',
    category: 'Logistics & Freight',
    relationshipStage: 'Pre-Evaluation Candidate' as VendorBackgroundProfile['relationshipStage'],
    priceCompetitivenessScore: 88,
    avgPriceVsMarket: 'Market Competitive',
    volumeDiscountTier: '5% above $50k',
    qualityScore: 90,
    onTimeRate: 92,
    invoiceAccuracy: 94,
    defectRatePercent: 0.8,
    avgLeadTimeDays: 5,
    paymentTerms: 'Net 30',
    warrantyCoverage: '12-Month Standard SLA',
    yearsInOperation: 6,
    certificationsText: 'ISO 9001',
    riskTier: 'Low Risk' as VendorBackgroundProfile['riskTier'],
    benefitsText: 'Competitive unit pricing\nDedicated account lead',
    tradeOffsText: 'Requires 5-day advance booking',
  });

  const [addDeliveryOpen, setAddDeliveryOpen] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({
    clientCompany: '',
    industry: 'Manufacturing',
    contractTitle: '',
    deliveryDate: new Date().toISOString().slice(0, 10),
    contractValue: 25000,
    outcome: 'Verified On-Time' as PriorClientDelivery['outcome'],
    daysVariance: 0,
    qualityRating: 94,
    clientFeedback: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(VENDOR_PROFILES_STORAGE_KEY, JSON.stringify(customProfiles));
    } catch {
      // Ignore storage errors
    }
  }, [customProfiles]);

  // Combine user-created evaluation profiles with any live vendors created in Buyer Portal
  const allProfiles = useMemo<VendorBackgroundProfile[]>(() => {
    const map = new Map<string, VendorBackgroundProfile>();

    for (const p of customProfiles) {
      map.set(p.vendorId, p);
    }

    for (const v of vendors) {
      if (!map.has(v.id)) {
        map.set(v.id, {
          vendorId: v.id,
          vendorName: v.name,
          category: v.category,
          relationshipStage: v.status === 'Active' ? 'Approved Partner' : 'Under Review',
          priceCompetitivenessScore: Math.max(70, Math.min(98, v.overallScore || 85)),
          avgPriceVsMarket: 'Contracted Rate',
          volumeDiscountTier: 'Standard Partner Tier',
          qualityScore: v.qualityScore,
          onTimeRate: v.onTimeRate,
          invoiceAccuracy: v.invoiceAccuracy,
          overallScore: v.overallScore,
          defectRatePercent: Number(Math.max(0.2, (100 - v.qualityScore) * 0.15).toFixed(1)),
          avgLeadTimeDays: 4,
          paymentTerms: v.paymentTerms,
          warrantyCoverage: 'Contracted SLA',
          yearsInOperation: 5,
          certifications: ['Verified Corporate Supplier'],
          riskTier: v.overallScore >= 85 ? 'Low Risk' : 'Moderate Risk',
          keyBenefits: [
            `Active supplier on ${v.paymentTerms} payment terms`,
            `Current performance rating: ${v.overallScore}/100`,
          ],
          tradeOffs: ['Add prior external client delivery logs below to enrich pre-evaluation history'],
          priorDeliveries: [],
        });
      }
    }

    return Array.from(map.values());
  }, [customProfiles, vendors]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(allProfiles.map((v) => v.category)))],
    [allProfiles]
  );

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProfiles.filter((v) => {
      const matchesCategory = categoryFilter === 'All' || v.category === categoryFilter;
      const matchesSearch =
        !q ||
        v.vendorName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.priorDeliveries.some(
          (d) =>
            d.clientCompany.toLowerCase().includes(q) ||
            d.contractTitle.toLowerCase().includes(q)
        );
      return matchesCategory && matchesSearch;
    });
  }, [allProfiles, categoryFilter, searchQuery]);

  const vendorA = allProfiles.find((v) => v.vendorId === vendorAId) || allProfiles[0];
  const vendorB =
    allProfiles.find((v) => v.vendorId === vendorBId) || allProfiles[1] || allProfiles[0];
  const dossierVendor =
    allProfiles.find((v) => v.vendorId === activeBackgroundId) || vendorB || vendorA;

  const comparisonChartData = useMemo(() => {
    if (!vendorA || !vendorB) return [];
    const sameVendor = vendorA.vendorId === vendorB.vendorId;
    return [
      {
        metric: 'Price Value',
        [vendorA.vendorName]: vendorA.priceCompetitivenessScore,
        ...(sameVendor ? {} : { [vendorB.vendorName]: vendorB.priceCompetitivenessScore }),
      },
      {
        metric: 'Quality',
        [vendorA.vendorName]: vendorA.qualityScore,
        ...(sameVendor ? {} : { [vendorB.vendorName]: vendorB.qualityScore }),
      },
      {
        metric: 'On-Time %',
        [vendorA.vendorName]: vendorA.onTimeRate,
        ...(sameVendor ? {} : { [vendorB.vendorName]: vendorB.onTimeRate }),
      },
      {
        metric: 'Invoice Accuracy',
        [vendorA.vendorName]: vendorA.invoiceAccuracy,
        ...(sameVendor ? {} : { [vendorB.vendorName]: vendorB.invoiceAccuracy }),
      },
      {
        metric: 'Overall Score',
        [vendorA.vendorName]: vendorA.overallScore,
        ...(sameVendor ? {} : { [vendorB.vendorName]: vendorB.overallScore }),
      },
    ];
  }, [vendorA, vendorB]);

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `CAND-${201 + customProfiles.length}`;
    const overallScore = Math.round(
      (Number(profileForm.onTimeRate) +
        Number(profileForm.qualityScore) +
        Number(profileForm.invoiceAccuracy)) /
        3
    );
    const created: VendorBackgroundProfile = {
      vendorId: id,
      vendorName: profileForm.vendorName.trim(),
      category: profileForm.category,
      relationshipStage: profileForm.relationshipStage,
      priceCompetitivenessScore: Number(profileForm.priceCompetitivenessScore),
      avgPriceVsMarket: profileForm.avgPriceVsMarket,
      volumeDiscountTier: profileForm.volumeDiscountTier,
      qualityScore: Number(profileForm.qualityScore),
      onTimeRate: Number(profileForm.onTimeRate),
      invoiceAccuracy: Number(profileForm.invoiceAccuracy),
      overallScore,
      defectRatePercent: Number(profileForm.defectRatePercent),
      avgLeadTimeDays: Number(profileForm.avgLeadTimeDays),
      paymentTerms: profileForm.paymentTerms,
      warrantyCoverage: profileForm.warrantyCoverage,
      yearsInOperation: Number(profileForm.yearsInOperation),
      certifications: profileForm.certificationsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      riskTier: profileForm.riskTier,
      keyBenefits: profileForm.benefitsText
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
      tradeOffs: profileForm.tradeOffsText
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean),
      priorDeliveries: [],
    };
    setCustomProfiles((prev) => [...prev, created]);
    if (!vendorAId) setVendorAId(created.vendorId);
    else setVendorBId(created.vendorId);
    setActiveBackgroundId(created.vendorId);
    setAddProfileOpen(false);
    setProfileForm((prev) => ({ ...prev, vendorName: '' }));
    addToast({
      type: 'success',
      title: 'Vendor profile added',
      description: `${created.vendorName} added for comparison and background verification.`,
    });
  };

  const handleAddPriorDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossierVendor) return;
    const newDelivery: PriorClientDelivery = {
      id: `HIST-${Date.now().toString().slice(-4)}`,
      clientCompany: deliveryForm.clientCompany.trim(),
      industry: deliveryForm.industry.trim(),
      contractTitle: deliveryForm.contractTitle.trim(),
      deliveryDate: deliveryForm.deliveryDate,
      contractValue: Number(deliveryForm.contractValue),
      onTimeDelivered: deliveryForm.outcome === 'Verified On-Time',
      outcome: deliveryForm.outcome,
      daysVariance: Number(deliveryForm.daysVariance),
      qualityRating: Number(deliveryForm.qualityRating),
      clientFeedback: deliveryForm.clientFeedback.trim(),
    };

    setCustomProfiles((prev) => {
      const exists = prev.some((p) => p.vendorId === dossierVendor.vendorId);
      if (exists) {
        return prev.map((p) =>
          p.vendorId === dossierVendor.vendorId
            ? { ...p, priorDeliveries: [newDelivery, ...p.priorDeliveries] }
            : p
        );
      }
      return [
        ...prev,
        {
          ...dossierVendor,
          priorDeliveries: [newDelivery, ...dossierVendor.priorDeliveries],
        },
      ];
    });
    setAddDeliveryOpen(false);
    setDeliveryForm((prev) => ({
      ...prev,
      clientCompany: '',
      contractTitle: '',
      clientFeedback: '',
    }));
    addToast({
      type: 'success',
      title: 'Prior delivery logged',
      description: `Added verified client history for ${dossierVendor.vendorName}.`,
    });
  };

  if (allProfiles.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Scale className="h-6 w-6" />
          </div>
          <div className="mx-auto max-w-lg space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              No Vendors Available for Comparison Yet
            </h2>
            <p className="text-sm text-slate-500">
              Add vendors in Buyer Vendor Management or add pre-evaluation vendor profiles below to compare price, quality, benefits, and prior deliveries for other companies.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddProfileOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-700 hover:to-purple-700"
          >
            <Plus className="h-4 w-4" />
            <span>Add Vendor for Evaluation</span>
          </button>
        </div>

        <Modal
          open={addProfileOpen}
          onClose={() => setAddProfileOpen(false)}
          title="Add Vendor Comparison Profile"
          subtitle="Enter pricing, quality metrics, benefits, and trade-offs for pre-order evaluation."
          size="lg"
        >
          <form onSubmit={handleAddProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vendor Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.vendorName}
                  onChange={(e) => setProfileForm({ ...profileForm, vendorName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={profileForm.category}
                  onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price Score (0-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={profileForm.priceCompetitivenessScore}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, priceCompetitivenessScore: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pricing vs. Market</label>
                <input
                  type="text"
                  required
                  value={profileForm.avgPriceVsMarket}
                  onChange={(e) => setProfileForm({ ...profileForm, avgPriceVsMarket: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quality Score (0-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={profileForm.qualityScore}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, qualityScore: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">On-Time Rate (%)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={profileForm.onTimeRate}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, onTimeRate: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Benefits (one per line)
                </label>
                <textarea
                  rows={3}
                  value={profileForm.benefitsText}
                  onChange={(e) => setProfileForm({ ...profileForm, benefitsText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trade-Offs (one per line)
                </label>
                <textarea
                  rows={3}
                  value={profileForm.tradeOffsText}
                  onChange={(e) => setProfileForm({ ...profileForm, tradeOffsText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAddProfileOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Save Evaluation Profile
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  const priceWinner =
    vendorA.priceCompetitivenessScore >= vendorB.priceCompetitivenessScore ? vendorA : vendorB;
  const qualityWinner = vendorA.qualityScore >= vendorB.qualityScore ? vendorA : vendorB;
  const deliveryWinner = vendorA.onTimeRate >= vendorB.onTimeRate ? vendorA : vendorB;

  return (
    <div className="space-y-6">
      {/* Top Pre-Evaluation Control Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Vendor Pre-Evaluation, Comparison &amp; Prior Client Background
            </h2>
            <p className="text-xs text-slate-500">
              Analyze supplier history across previous client companies and compare price, quality, delivery speed, and benefits before awarding orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddProfileOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap self-start lg:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Vendor for Comparison</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-100 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Vendor (A)
            </label>
            <select
              value={vendorA.vendorId}
              onChange={(e) => setVendorAId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            >
              {allProfiles.map((v) => (
                <option key={v.vendorId} value={v.vendorId}>
                  {v.vendorName} — {v.category} ({v.relationshipStage})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Compared Vendor / Candidate (B)
            </label>
            <select
              value={vendorB.vendorId}
              onChange={(e) => {
                setVendorBId(e.target.value);
                setActiveBackgroundId(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-purple-600 focus:bg-white focus:outline-none"
            >
              {allProfiles.map((v) => (
                <option key={v.vendorId} value={v.vendorId}>
                  {v.vendorName} — {v.category} ({v.relationshipStage})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Category Advantage Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Best Price Advantage</p>
            <DollarSign className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-lg font-bold text-slate-900 truncate">
            {priceWinner.vendorName}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Score {priceWinner.priceCompetitivenessScore}/100 · {priceWinner.avgPriceVsMarket}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Highest Quality &amp; Lowest Defects</p>
            <Award className="h-4 w-4 text-purple-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-lg font-bold text-slate-900 truncate">
            {qualityWinner.vendorName}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Quality {qualityWinner.qualityScore}/100 · {qualityWinner.defectRatePercent}% defect rate
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Top Delivery Reliability</p>
            <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-lg font-bold text-slate-900 truncate">
            {deliveryWinner.vendorName}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {deliveryWinner.onTimeRate}% On-Time · {deliveryWinner.avgLeadTimeDays} days avg lead time
          </p>
        </div>
      </div>

      {/* Price, Quality & Reliability Comparison Chart + Difference Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Price vs. Quality &amp; SLA Chart
            </h3>
            <p className="text-xs text-slate-500">
              Head-to-head benchmark across key procurement dimensions
            </p>
          </div>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey={vendorA.vendorName} fill="#2563EB" radius={[4, 4, 0, 0]} />
                {vendorA.vendorId !== vendorB.vendorId && (
                  <Bar dataKey={vendorB.vendorName} fill="#7C3AED" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Direct Differences Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Key Differences: Price, Quality &amp; Terms
              </h3>
              <p className="text-xs text-slate-500">
                Side-by-side comparison before selecting a vendor
              </p>
            </div>
            <Scale className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Criterion</th>
                  <th className="px-4 py-3 text-blue-700">{vendorA.vendorName}</th>
                  <th className="px-4 py-3 text-purple-700">{vendorB.vendorName}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">Relationship Stage</td>
                  <td className="px-4 py-3"><StatusBadge status={vendorA.relationshipStage} /></td>
                  <td className="px-4 py-3"><StatusBadge status={vendorB.relationshipStage} /></td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">Pricing vs. Market</td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                    {vendorA.priceCompetitivenessScore}/100 ({vendorA.avgPriceVsMarket})
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                    {vendorB.priceCompetitivenessScore}/100 ({vendorB.avgPriceVsMarket})
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">Volume Discounts</td>
                  <td className="px-4 py-3 text-slate-700">{vendorA.volumeDiscountTier}</td>
                  <td className="px-4 py-3 text-slate-700">{vendorB.volumeDiscountTier}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">Quality &amp; Defect Rate</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-900">
                    {vendorA.qualityScore}% ({vendorA.defectRatePercent}% defects)
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-900">
                    {vendorB.qualityScore}% ({vendorB.defectRatePercent}% defects)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">On-Time &amp; Lead Time</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-900">
                    {vendorA.onTimeRate}% · {vendorA.avgLeadTimeDays} days
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-900">
                    {vendorB.onTimeRate}% · {vendorB.avgLeadTimeDays} days
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-600">Payment Terms &amp; Risk</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs mr-2">{vendorA.paymentTerms}</span>
                    <StatusBadge status={vendorA.riskTier} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs mr-2">{vendorB.paymentTerms}</span>
                    <StatusBadge status={vendorB.riskTier} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Benefits & Trade-Offs Side-by-Side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          { vendor: vendorA, label: 'Vendor A', accent: 'text-blue-700' },
          { vendor: vendorB, label: 'Vendor B', accent: 'text-purple-700' },
        ].map(({ vendor, label, accent }) => (
          <div
            key={`${label}-${vendor.vendorId}`}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className={`text-xs font-semibold ${accent}`}>
                  {label} · {vendor.yearsInOperation} yrs in operation
                </p>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {vendor.vendorName}
                </h3>
              </div>
              <StatusBadge status={vendor.riskTier} />
            </div>

            <div>
              <p className="text-xs font-semibold text-emerald-700 mb-2">
                Key Benefits of {vendor.vendorName}
              </p>
              <ul className="space-y-2">
                {vendor.keyBenefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-amber-800 mb-2">
                Key Differences &amp; Trade-Offs
              </p>
              <ul className="space-y-1.5">
                {vendor.tradeOffs.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Certifications: {vendor.certifications.join(' · ')}</span>
              <span className="font-medium text-slate-700">{vendor.warrantyCoverage}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Previous Deliveries for Other Companies (Pre-Evaluation Background Check) */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Vendor Background &amp; Previous Deliveries for Other Companies
            </h3>
            <p className="text-xs text-slate-500">
              Verify how each vendor performed for prior external clients before onboarding or placing a PO.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vendor or client company..."
                className="w-full sm:w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAddDeliveryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Prior Client Delivery</span>
            </button>
          </div>
        </div>

        {/* Vendor Selector Tabs for Background Dossier */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          {filteredDirectory.map((v) => {
            const active = dossierVendor.vendorId === v.vendorId;
            return (
              <button
                key={v.vendorId}
                type="button"
                onClick={() => setActiveBackgroundId(v.vendorId)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {v.vendorName}
                {v.relationshipStage === 'Pre-Evaluation Candidate' ? ' (Candidate)' : ''}
              </button>
            );
          })}
        </div>

        {/* Active Vendor Background Summary + Prior Client Deliveries */}
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-sm font-bold text-slate-900">
                    {dossierVendor.vendorName}
                  </p>
                  <StatusBadge status={dossierVendor.relationshipStage} />
                  <StatusBadge status={dossierVendor.riskTier} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {dossierVendor.category} · {dossierVendor.yearsInOperation} years operating ·{' '}
                  {dossierVendor.certifications.join(', ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-right">
              <div>
                <p className="text-xs text-slate-500">Prior On-Time</p>
                <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {dossierVendor.onTimeRate}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Quality Rating</p>
                <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {dossierVendor.qualityScore}/100
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pricing</p>
                <p className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                  {dossierVendor.avgPriceVsMarket}
                </p>
              </div>
            </div>
          </div>

          {dossierVendor.priorDeliveries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
              No prior external client deliveries logged for {dossierVendor.vendorName} yet. Click &ldquo;Log Prior Client Delivery&rdquo; above to record verified reference history.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th className="px-4 py-3">Previous Client Company</th>
                    <th className="px-4 py-3">Contract Delivered</th>
                    <th className="px-4 py-3">Delivery Date</th>
                    <th className="px-4 py-3 text-right">Contract Value</th>
                    <th className="px-4 py-3 text-right">Quality</th>
                    <th className="px-4 py-3">Outcome &amp; Variance</th>
                    <th className="px-4 py-3">Verified Client Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {dossierVendor.priorDeliveries.map((del) => (
                    <tr key={del.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                          <div>
                            <p className="font-semibold text-slate-900">{del.clientCompany}</p>
                            <p className="text-xs text-slate-500">{del.industry}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-800">{del.contractTitle}</td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDate(del.deliveryDate)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(del.contractValue)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {del.qualityRating}/100
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="space-y-1">
                          <StatusBadge status={del.outcome} />
                          <p className="font-mono text-[11px] text-slate-500">
                            {del.daysVariance === 0
                              ? 'Exact schedule'
                              : del.daysVariance < 0
                                ? `${Math.abs(del.daysVariance)}d early`
                                : `+${del.daysVariance}d late`}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                        {del.clientFeedback}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Vendor Comparison Profile Modal */}
      <Modal
        open={addProfileOpen}
        onClose={() => setAddProfileOpen(false)}
        title="Add Vendor Comparison Profile"
        subtitle="Enter pricing, quality metrics, benefits, and trade-offs for pre-order evaluation."
        size="lg"
      >
        <form onSubmit={handleAddProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vendor Name</label>
              <input
                type="text"
                required
                value={profileForm.vendorName}
                onChange={(e) => setProfileForm({ ...profileForm, vendorName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                required
                value={profileForm.category}
                onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Price Score (0-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={profileForm.priceCompetitivenessScore}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, priceCompetitivenessScore: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pricing vs. Market</label>
              <input
                type="text"
                required
                value={profileForm.avgPriceVsMarket}
                onChange={(e) => setProfileForm({ ...profileForm, avgPriceVsMarket: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quality Score (0-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={profileForm.qualityScore}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, qualityScore: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">On-Time Rate (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={profileForm.onTimeRate}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, onTimeRate: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Key Benefits (one per line)
              </label>
              <textarea
                rows={3}
                value={profileForm.benefitsText}
                onChange={(e) => setProfileForm({ ...profileForm, benefitsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Trade-Offs (one per line)
              </label>
              <textarea
                rows={3}
                value={profileForm.tradeOffsText}
                onChange={(e) => setProfileForm({ ...profileForm, tradeOffsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddProfileOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Save Evaluation Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Prior Client Delivery Modal */}
      <Modal
        open={addDeliveryOpen}
        onClose={() => setAddDeliveryOpen(false)}
        title={`Log Prior Delivery · ${dossierVendor.vendorName}`}
        subtitle="Record verified performance for another client company."
      >
        <form onSubmit={handleAddPriorDelivery} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Client Company</label>
              <input
                type="text"
                required
                value={deliveryForm.clientCompany}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, clientCompany: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                required
                value={deliveryForm.industry}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, industry: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contract Delivered</label>
              <input
                type="text"
                required
                value={deliveryForm.contractTitle}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, contractTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Date</label>
              <input
                type="date"
                required
                value={deliveryForm.deliveryDate}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contract Value (USD)</label>
              <input
                type="number"
                min={1}
                required
                value={deliveryForm.contractValue}
                onChange={(e) =>
                  setDeliveryForm({ ...deliveryForm, contractValue: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Outcome</label>
              <select
                value={deliveryForm.outcome}
                onChange={(e) =>
                  setDeliveryForm({
                    ...deliveryForm,
                    outcome: e.target.value as PriorClientDelivery['outcome'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Verified On-Time">Verified On-Time</option>
                <option value="Minor Delay">Minor Delay</option>
                <option value="Quality Escalation">Quality Escalation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quality Rating (0-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={deliveryForm.qualityRating}
                onChange={(e) =>
                  setDeliveryForm({ ...deliveryForm, qualityRating: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Client Feedback</label>
            <textarea
              rows={2}
              required
              value={deliveryForm.clientFeedback}
              onChange={(e) => setDeliveryForm({ ...deliveryForm, clientFeedback: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddDeliveryOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Save Prior Delivery
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
