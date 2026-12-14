import { bindChartTooltips, renderBarChartSvg, renderDonutChartSvg, renderLineChartSvg } from '../charts.js';
import {
  closeModal,
  openConfirmDialog,
  openModal,
  renderDataTable,
  renderStarDisplay,
  renderStarPicker,
  renderStatCard,
  renderStatusBadge,
  renderThreeWayMatchCard,
} from '../components.js';
import { CATEGORY_DEFAULT_PRODUCTS } from '../data.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import {
  downloadCsv,
  escapeHtml,
  formatCurrency,
  formatCurrencyExact,
  formatDate,
} from '../utils.js';

const uiState = {
  vendors: { search: '', status: 'All' },
  pos: { search: '', status: 'All' },
  deliveries: { search: '', status: 'All' },
  deliveryHistoryVendor: 'All',
  grns: { search: '', status: 'All' },
  perf: { search: '', status: 'All' },
  perfTrendVendorId: '',
  invoices: { search: '', status: 'All' },
  payments: { search: '', status: 'All' },
};

function getVendorUsualProducts(vendor, purchaseOrders = []) {
  const base =
    Array.isArray(vendor?.usualProducts) && vendor.usualProducts.length > 0
      ? vendor.usualProducts
      : CATEGORY_DEFAULT_PRODUCTS[vendor?.category] || ['General Procurement Supplies'];
  const poItems = purchaseOrders
    .filter((po) => po.vendorId === vendor?.id)
    .flatMap((po) => (po.items || []).map((it) => it.description))
    .filter(Boolean);

  const seen = new Set(base.map((p) => p.toLowerCase()));
  const merged = [...base];
  for (const item of poItems) {
    if (!seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      merged.push(item);
    }
  }
  return merged;
}

function getVendorPreviousPerformance(vendor) {
  const history = Array.isArray(vendor?.previousPerformance) ? [...vendor.previousPerformance] : [];
  if (history.length > 0) {
    // Keep Q4 / latest row aligned with live score if updated by ratings
    const lastIdx = history.length - 1;
    history[lastIdx] = {
      ...history[lastIdx],
      deliveryRate: vendor.onTimeRate ?? history[lastIdx].deliveryRate,
      qualityScore: vendor.qualityScore ?? history[lastIdx].qualityScore,
      fulfilmentRate: vendor.fulfilmentRate ?? history[lastIdx].fulfilmentRate,
      invoiceAccuracy: vendor.invoiceAccuracy ?? history[lastIdx].invoiceAccuracy,
      overallScore: Number(vendor.overallScore ?? history[lastIdx].overallScore),
    };
  }
  return history;
}

function getPerformanceTrendInfo(vendor) {
  const hist = getVendorPreviousPerformance(vendor);
  if (hist.length < 2) {
    return { delta: null, label: 'New baseline', tone: 'slate' };
  }
  const prev = Number(hist[hist.length - 2].overallScore || 0);
  const curr = Number(hist[hist.length - 1].overallScore || 0);
  const diff = Number((curr - prev).toFixed(1));
  if (diff > 0) return { delta: diff, label: `+${diff}% vs ${hist[hist.length - 2].period}`, tone: 'emerald' };
  if (diff < 0) return { delta: diff, label: `${diff}% vs ${hist[hist.length - 2].period}`, tone: 'red' };
  return { delta: 0, label: `0.0% vs ${hist[hist.length - 2].period}`, tone: 'slate' };
}

function getVendorDeliveryHistory(vendor, snapshot, comparisonProfiles = []) {
  if (!vendor) return [];
  const { purchaseOrders = [], deliveries = [], grns = [] } = snapshot;

  const liveRecords = deliveries
    .filter((d) => d.vendorId === vendor.id)
    .map((d) => {
      const po = purchaseOrders.find((p) => p.id === d.poId);
      const grn = grns.find((g) => g.poId === d.poId);
      const productsStr =
        po?.items?.map((it) => `${it.description} (${it.quantity})`).join(', ') ||
        po?.title ||
        'Scheduled Shipment';
      const targetDate = po?.expectedDeliveryDate || d.estimatedArrival;
      const actualDate = d.deliveredDate || d.estimatedArrival || d.dispatchDate;
      let daysVariance = 0;
      if (d.status === 'Delivered' && targetDate && actualDate) {
        daysVariance = Math.round((new Date(actualDate) - new Date(targetDate)) / 86400000);
      } else if (d.status === 'Delayed') {
        daysVariance = 2;
      }
      return {
        id: d.id,
        date: actualDate || d.dispatchDate,
        poRef: d.poId,
        clientOrFacility: 'Veridian Buyer Receiving Dock',
        productsDelivered: productsStr,
        quantitySummary: po ? `${po.items.reduce((s, it) => s + Number(it.quantity), 0)} units` : '—',
        carrier: d.carrier,
        outcome: d.status,
        daysVariance,
        qualityRating: grn
          ? grn.receivedQty > 0
            ? Math.round((grn.acceptedQty / grn.receivedQty) * 100)
            : 100
          : vendor.qualityScore || null,
        contractValue: po?.totalAmount || 0,
        note: d.delayReason || d.milestones?.[d.milestones.length - 1]?.note || 'Live shipment record',
        isLive: true,
      };
    });

  const seededHistory = (vendor.deliveryHistory || []).map((h) => ({ ...h, isLive: false }));

  const seenRefs = new Set([
    ...liveRecords.map((r) => `${r.poRef}|${r.date}`),
    ...seededHistory.map((r) => `${r.id}|${r.poRef || r.productsDelivered}`),
  ]);

  const profile = comparisonProfiles.find((p) => p.vendorId === vendor.id);
  const extraProfileHistory = (profile?.priorDeliveries || [])
    .filter((d) => !seenRefs.has(`${d.id}|${d.contractTitle}`))
    .map((d) => ({
      id: d.id,
      date: d.deliveryDate,
      poRef: d.id,
      clientOrFacility: d.clientCompany,
      productsDelivered: d.contractTitle,
      quantitySummary: 'Verified Lot',
      carrier: 'Partner Freight',
      outcome: d.outcome,
      daysVariance: d.daysVariance ?? 0,
      qualityRating: d.qualityRating ?? vendor.qualityScore,
      contractValue: d.contractValue || 0,
      note: d.clientFeedback || 'Verified prior client delivery',
      isLive: false,
    }));

  return [...liveRecords, ...seededHistory, ...extraProfileHistory].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );
}

function renderProductChips(products, maxVisible = 2) {
  if (!products || products.length === 0) {
    return `<span class="text-xs text-slate-400">Not specified</span>`;
  }
  const visible = products.slice(0, maxVisible);
  const remaining = products.length - visible.length;
  return `
    <div class="product-chip-list">
      ${visible
        .map(
          (prod) => `
        <span class="product-chip">
          ${icon('package-check', 'icon-xs')}
          <span>${escapeHtml(prod)}</span>
        </span>
      `
        )
        .join('')}
      ${remaining > 0 ? `<span class="product-chip-more">+${remaining} more</span>` : ''}
    </div>
  `;
}

function renderVarianceLabel(daysVariance, outcome) {
  if (outcome === 'In Transit' || outcome === 'Scheduled') {
    return `<span class="text-xs text-slate-500">En route</span>`;
  }
  if (daysVariance === 0) return `<span class="font-mono text-xs text-emerald-700">On-Time (0d)</span>`;
  if (daysVariance < 0) return `<span class="font-mono text-xs text-emerald-700">${Math.abs(daysVariance)}d early</span>`;
  return `<span class="font-mono text-xs text-red-600">+${daysVariance}d late</span>`;
}

export function openVendorDossierModal(vendorId) {
  const { snapshot, comparisonProfiles } = store;
  const vendor = snapshot.vendors.find((v) => v.id === vendorId);
  if (!vendor) return;

  const usualProducts = getVendorUsualProducts(vendor, snapshot.purchaseOrders);
  const prevPerf = getVendorPreviousPerformance(vendor);
  const trend = getPerformanceTrendInfo(vendor);
  const historyRows = getVendorDeliveryHistory(vendor, snapshot, comparisonProfiles);
  const vendorDealRatings = snapshot.dealRatings.filter((r) => r.vendorId === vendor.id);

  openModal({
    title: `${vendor.name} · Supplier History & Catalog`,
    subtitle: `${vendor.id} · ${vendor.category} · ${vendor.location || 'India'} · ${vendor.contactName}`,
    size: 'xl',
    bodyHtml: `
      <div class="space-y-5">
        <!-- Summary Strip -->
        <div class="grid grid-cols-1 sm-grid-3 gap-3">
          <div class="match-box">
            <div class="flex items-center justify-between gap-2">
              <p class="text-xs font-medium text-slate-500">Current Weighted Score</p>
              ${renderStatusBadge(vendor.status)}
            </div>
            <div class="mt-1.5 flex items-baseline gap-2">
              <p class="font-mono text-xl font-bold text-slate-900 tabular-nums">${Number(vendor.overallScore || 0).toFixed(1)}%</p>
              <span class="status-badge badge-${trend.tone === 'emerald' ? 'emerald' : trend.tone === 'red' ? 'red' : 'slate'}">${escapeHtml(trend.label)}</span>
            </div>
            <p class="mt-1 text-xs text-slate-500">Delivery ${vendor.onTimeRate}% · QA ${vendor.qualityScore}% · Fulfilment ${vendor.fulfilmentRate ?? 0}%</p>
          </div>
          <div class="match-box">
            <p class="text-xs font-medium text-slate-500">Delivery Track Record</p>
            <p class="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">${historyRows.length} Deliveries</p>
            <p class="mt-1 text-xs text-slate-500">
              ${historyRows.filter((r) => r.daysVariance <= 0 && r.outcome !== 'Delayed' && r.outcome !== 'Quality Escalation').length} on-time · Terms ${escapeHtml(vendor.paymentTerms)}
            </p>
          </div>
          <div class="match-box">
            <p class="text-xs font-medium text-slate-500">Buyer Deal Rating &amp; Contact</p>
            <div class="mt-1.5">
              ${
                vendorDealRatings.length > 0
                  ? renderStarDisplay(
                      vendorDealRatings.reduce((s, r) => s + r.overallRating, 0) / vendorDealRatings.length,
                      'sm'
                    )
                  : `<span class="text-sm font-semibold text-slate-800">Rating ${vendor.rating ?? Math.round(vendor.overallScore)}%</span>`
              }
            </div>
            <p class="mt-1 text-xs text-slate-500 truncate">${escapeHtml(vendor.email)} · ${escapeHtml(vendor.phone)}</p>
          </div>
        </div>

        <!-- 1. Usual Products Delivered -->
        <div class="rounded-xl border bg-slate-50 p-4 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-blue-600">${icon('package-check', 'icon-md')}</span>
              <h3 class="text-sm font-semibold text-slate-900">Products Usually Supplied &amp; Delivered</h3>
            </div>
            <span class="text-xs text-slate-500">${escapeHtml(vendor.category)}</span>
          </div>
          ${renderProductChips(usualProducts, 12)}
        </div>

        <!-- 2. Previous Performance History -->
        <div class="card card-overflow">
          <div class="card-header-bordered">
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Previous Performance History (Quarterly SLA)</h3>
              <p class="text-xs text-slate-500">Historical progression across Delivery (40%), Quality (30%), Fulfilment (20%), and Invoice Accuracy (10%)</p>
            </div>
            <span class="text-purple-600">${icon('trending-up', 'icon-md')}</span>
          </div>
          ${
            prevPerf.length === 0
              ? `<div class="p-4 text-xs text-slate-500">New vendor baseline — quarterly historical scorecards will populate after initial orders complete.</div>`
              : `<div class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th class="text-right">Delivery (40%)</th>
                        <th class="text-right">Quality (30%)</th>
                        <th class="text-right">Fulfilment (20%)</th>
                        <th class="text-right">Invoice Acc. (10%)</th>
                        <th class="text-right">Orders</th>
                        <th class="text-right">Overall Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${prevPerf
                        .map(
                          (qRow, idx) => `
                        <tr>
                          <td class="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                            ${escapeHtml(qRow.period)}${idx === prevPerf.length - 1 ? ' <span class="text-blue-600">(Current)</span>' : ''}
                          </td>
                          <td class="text-right font-mono tabular-nums">${qRow.deliveryRate}%</td>
                          <td class="text-right font-mono tabular-nums">${qRow.qualityScore}%</td>
                          <td class="text-right font-mono tabular-nums">${qRow.fulfilmentRate}%</td>
                          <td class="text-right font-mono tabular-nums">${qRow.invoiceAccuracy}%</td>
                          <td class="text-right font-mono tabular-nums">${qRow.ordersDelivered}</td>
                          <td class="text-right font-mono font-bold text-blue-700 tabular-nums">${Number(qRow.overallScore).toFixed(1)}%</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>

        <!-- 3. Complete Delivery History -->
        <div class="card card-overflow">
          <div class="card-header-bordered">
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Vendor Delivery History</h3>
              <p class="text-xs text-slate-500">Past completed dispatches, carrier tracking outcomes, products delivered, and active orders</p>
            </div>
            <span class="text-blue-600">${icon('history', 'icon-md')}</span>
          </div>
          ${
            historyRows.length === 0
              ? `<div class="p-4 text-xs text-slate-500">No deliveries logged yet for ${escapeHtml(vendor.name)}.</div>`
              : `<div class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Date / Ref</th>
                        <th>Products Delivered</th>
                        <th>Receiving Hub / Client</th>
                        <th>Carrier</th>
                        <th>Outcome &amp; Schedule</th>
                        <th class="text-right">QA</th>
                        <th class="text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${historyRows
                        .map(
                          (row) => `
                        <tr>
                          <td class="whitespace-nowrap">
                            <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${formatDate(row.date)}</p>
                            <p class="font-mono text-xs text-slate-500">${escapeHtml(row.poRef)}</p>
                          </td>
                          <td>
                            <p class="font-medium text-slate-900">${escapeHtml(row.productsDelivered)}</p>
                            <p class="text-xs text-slate-500">${escapeHtml(row.quantitySummary || '')}${row.note ? ` · ${escapeHtml(row.note)}` : ''}</p>
                          </td>
                          <td class="text-xs text-slate-700">${escapeHtml(row.clientOrFacility)}</td>
                          <td class="text-xs text-slate-600 whitespace-nowrap">${escapeHtml(row.carrier)}</td>
                          <td class="whitespace-nowrap">
                            <div class="space-y-1">
                              ${renderStatusBadge(row.outcome)}
                              <div>${renderVarianceLabel(row.daysVariance, row.outcome)}</div>
                            </div>
                          </td>
                          <td class="text-right font-mono font-semibold tabular-nums">${row.qualityRating != null ? `${row.qualityRating}%` : '—'}</td>
                          <td class="text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">${row.contractValue ? formatCurrency(row.contractValue) : '—'}</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>
    `,
  });
}

function bindDataTableControls(root, stateBucket, rerender) {
  const searchEl = root.querySelector('[data-table-search]');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      stateBucket.search = e.target.value;
      rerender();
    });
  }
  root.querySelectorAll('[data-table-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stateBucket.status = btn.getAttribute('data-filter-value') || 'All';
      rerender();
    });
  });
}

/* 1. BUYER OVERVIEW */
export function renderBuyerOverviewPage({ navigate, rerender }) {
  const { vendors, purchaseOrders, deliveries, invoices, payments } = store.snapshot;

  const totalVendors = vendors.length;
  const activePOs = purchaseOrders.filter((p) =>
    ['Pending', 'Pending Response', 'Accepted', 'Processing', 'In Transit', 'Delayed'].includes(p.status)
  ).length;
  const pendingDeliveries = deliveries.filter((d) => d.status !== 'Delivered').length;
  const invoicesAwaitingApproval = invoices.filter((i) =>
    ['Pending', 'Submitted', 'Under Review', 'Overdue'].includes(i.status)
  ).length;
  const totalOutstandingPayments = invoices
    .filter((i) => !['Paid', 'Rejected'].includes(i.status))
    .reduce((sum, i) => sum + i.billedAmount, 0);

  const overviewChartData = vendors.map((v) => ({
    name: v.shortName || v.name,
    onTimeRate: v.onTimeRate,
    qualityScore: v.qualityScore,
    fulfilmentRate: v.fulfilmentRate ?? 0,
    overallScore: v.overallScore,
  }));

  const recentPOs = purchaseOrders.slice(0, 5);
  const recentInvoices = invoices.slice(0, 5);
  const deliveryAlerts = deliveries.filter(
    (d) => d.status === 'Delayed' || d.status === 'In Transit' || d.status === 'Scheduled'
  );

  const activeVendorsCount = vendors.filter((v) => v.status === 'Active').length;
  const inactiveVendorsCount = vendors.filter((v) => v.status === 'Inactive').length;
  const underReviewVendorsCount = vendors.filter((v) => v.status === 'Under Review').length;
  const delayedDeliveriesCount = deliveries.filter((d) => d.status === 'Delayed').length;
  const totalPOVolume = purchaseOrders.reduce((s, po) => s + po.totalAmount, 0);

  const html = `
    <div class="space-y-6">
      <section class="overview-hero">
        <div class="min-w-0">
          <h2 class="overview-hero-title">Procurement &amp; Accounts Payable Command</h2>
          <div class="overview-hero-meta">
            <span>${activeVendorsCount} Active Suppliers</span>
            <span aria-hidden="true">&middot;</span>
            <span class="tabular-nums">${formatCurrency(totalPOVolume)} Committed PO Volume</span>
            <span aria-hidden="true">&middot;</span>
            <span class="tabular-nums">${invoicesAwaitingApproval} Invoices In Queue</span>
          </div>
        </div>
        <button type="button" data-nav="/buyer/purchase-orders" class="btn btn-md btn-gradient">
          ${icon('plus', 'icon-sm')}
          <span>Manage Purchase Orders</span>
        </button>
      </section>

      <!-- 5 Required Buyer Overview KPIs -->
      <div class="grid grid-cols-1 sm-grid-2 xl-grid-5 gap-4">
        ${renderStatCard({
          title: 'Total Vendors',
          value: totalVendors,
          subtitle: `${activeVendorsCount} active · ${inactiveVendorsCount} inactive${underReviewVendorsCount > 0 ? ` · ${underReviewVendorsCount} review` : ''}`,
          iconName: 'building-2',
          accent: 'blue',
          navTo: '/buyer/vendors',
        })}
        ${renderStatCard({
          title: 'Active Purchase Orders',
          value: activePOs,
          subtitle: 'Pending, processing, or in transit',
          iconName: 'shopping-cart',
          accent: 'purple',
          navTo: '/buyer/purchase-orders',
        })}
        ${renderStatCard({
          title: 'Pending Deliveries',
          value: pendingDeliveries,
          subtitle: `${delayedDeliveriesCount} delayed shipment${delayedDeliveriesCount === 1 ? '' : 's'}`,
          iconName: 'truck',
          accent: 'amber',
          navTo: '/buyer/deliveries',
        })}
        ${renderStatCard({
          title: 'Invoices Awaiting Approval',
          value: invoicesAwaitingApproval,
          subtitle: 'Pending, under review & overdue',
          iconName: 'file-warning',
          accent: 'blue',
          navTo: '/buyer/invoices',
        })}
        ${renderStatCard({
          title: 'Total Outstanding Payments',
          value: formatCurrency(totalOutstandingPayments),
          subtitle: `${payments.filter((p) => p.status === 'Overdue').length} overdue · ${payments.filter((p) => p.status === 'Pending').length} pending`,
          iconName: 'credit-card',
          accent: 'red',
          navTo: '/buyer/payments',
        })}
      </div>

      <!-- Vendor Performance Chart & Delivery Alerts -->
      <div class="grid grid-cols-1 lg-grid-12 gap-6">
        <div class="card card-p5 lg-col-span-8">
          <div class="card-header">
            <div>
              <h2 class="section-title">Vendor Performance Overview</h2>
              <p class="section-subtitle">
                Weighted supplier scorecard across Delivery (40%), Quality (30%), Fulfilment (20%) &amp; Overall Score
              </p>
            </div>
            <button type="button" data-nav="/buyer/performance" class="btn-link-blue">
              <span>Full Scorecards</span>
              ${icon('arrow-up-right', 'icon-sm')}
            </button>
          </div>
          <div class="mt-4 h-72 w-full">
            ${
              overviewChartData.length === 0
                ? `<div class="empty-box h-full">
                    <p class="text-sm font-medium text-slate-700">No vendor performance history yet</p>
                    <p class="mt-1 text-xs text-slate-500">
                      Registered vendors and completed purchase orders populate SLA performance trends.
                    </p>
                  </div>`
                : renderBarChartSvg({
                    data: overviewChartData,
                    labelKey: 'name',
                    series: [
                      { key: 'onTimeRate', name: 'Delivery (40%)', color: '#2563EB', darkColor: '#60A5FA' },
                      { key: 'qualityScore', name: 'Quality (30%)', color: '#7C3AED', darkColor: '#A78BFA' },
                      { key: 'fulfilmentRate', name: 'Fulfilment (20%)', color: '#0284C7', darkColor: '#38BDF8' },
                      { key: 'overallScore', name: 'Overall Score %', color: '#059669', darkColor: '#34D399' },
                    ],
                    domainMax: 100,
                    valueFormatter: (v) => `${v}%`,
                  })
            }
          </div>
        </div>

        <div class="card card-p5 lg-col-span-4 flex flex-col">
          <div class="card-header">
            <div>
              <h2 class="section-title">Delivery Alerts</h2>
              <p class="section-subtitle">Live transit exceptions &amp; arrivals</p>
            </div>
            <button type="button" data-nav="/buyer/deliveries" class="btn-link-blue">Track All</button>
          </div>

          <div class="mt-4 flex-1 space-y-3">
            ${
              deliveryAlerts.length === 0
                ? `<p class="py-8 text-center text-sm text-slate-500">All active shipments are operating on schedule.</p>`
                : deliveryAlerts
                    .map(
                      (del) => `
                  <div class="rounded-lg border p-3.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(del.poId)}</span>
                      ${renderStatusBadge(del.status)}
                    </div>
                    <p class="mt-1.5 text-sm font-medium text-slate-800">${escapeHtml(del.vendorName)}</p>
                    <p class="mt-0.5 text-xs text-slate-500">
                      ${escapeHtml(del.carrier)} · ETA ${formatDate(del.estimatedArrival)}
                    </p>
                    ${
                      del.delayReason
                        ? `<div class="mt-2 alert alert-red">
                            ${icon('alert-triangle', 'icon-sm')}
                            <span>${escapeHtml(del.delayReason)}</span>
                          </div>`
                        : ''
                    }
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>

      <!-- Recent Purchase Orders & Recent Invoice Activity -->
      <div class="grid grid-cols-1 xl-grid-2 gap-6">
        <div class="card card-overflow">
          <div class="card-header-bordered">
            <div>
              <h2 class="section-title">Recent Purchase Orders</h2>
              <p class="section-subtitle">Latest procurement dispatches</p>
            </div>
            <button type="button" data-nav="/buyer/purchase-orders" class="btn-link-blue">Manage POs</button>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Vendor</th>
                  <th class="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${
                  recentPOs.length === 0
                    ? `<tr><td colspan="4" class="py-8 text-center text-xs text-slate-500">No purchase orders created yet.</td></tr>`
                    : recentPOs
                        .map(
                          (po) => `
                      <tr>
                        <td class="font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">${escapeHtml(po.id)}</td>
                        <td>
                          <p class="font-medium text-slate-900 truncate" style="max-width:180px;">${escapeHtml(po.vendorName)}</p>
                          <p class="text-xs text-slate-500 truncate" style="max-width:180px;">${escapeHtml(po.title)}</p>
                        </td>
                        <td class="text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">${formatCurrency(po.totalAmount)}</td>
                        <td>${renderStatusBadge(po.status)}</td>
                      </tr>
                    `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card card-overflow">
          <div class="card-header-bordered">
            <div>
              <h2 class="section-title">Recent Invoice Activity</h2>
              <p class="section-subtitle">3-way match verification &amp; approvals</p>
            </div>
            <button type="button" data-nav="/buyer/invoices" class="btn-link-blue">Review Invoices</button>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Vendor</th>
                  <th class="text-right">Billed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${
                  recentInvoices.length === 0
                    ? `<tr><td colspan="4" class="py-8 text-center text-xs text-slate-500">No invoice activity recorded yet.</td></tr>`
                    : recentInvoices
                        .map(
                          (inv) => `
                      <tr>
                        <td class="whitespace-nowrap">
                          <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(inv.invoiceNumber)}</p>
                          <p class="text-xs text-slate-500 font-mono">${escapeHtml(inv.poId)}</p>
                        </td>
                        <td>
                          <p class="font-medium text-slate-900 truncate" style="max-width:170px;">${escapeHtml(inv.vendorName)}</p>
                          <p class="text-xs text-slate-500">${escapeHtml(inv.matchStatus)}</p>
                        </td>
                        <td class="text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">${formatCurrency(inv.billedAmount)}</td>
                        <td>${renderStatusBadge(inv.status)}</td>
                      </tr>
                    `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Registered Vendors & Pending Approvals -->
      <div class="card card-overflow">
        <div class="card-header-bordered">
          <div>
            <h2 class="section-title">Registered Vendors &amp; Approvals</h2>
            <p class="section-subtitle">
              Suppliers registered through the Vendor Portal automatically appear here for management
            </p>
          </div>
          <button type="button" data-nav="/buyer/vendors" class="btn-link-blue">Manage All Vendors</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Usual Delivered Products</th>
                <th>Location &amp; Score</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                vendors.length === 0
                  ? `<tr><td colspan="5" class="py-8 text-center text-xs text-slate-500">No vendors registered yet. Registered vendor profiles will appear here automatically.</td></tr>`
                  : vendors
                      .map((v) => {
                        const products = getVendorUsualProducts(v, purchaseOrders);
                        const trend = getPerformanceTrendInfo(v);
                        return `
                    <tr>
                      <td>
                        <p class="font-semibold text-slate-900">${escapeHtml(v.name)}</p>
                        <p class="font-mono text-xs text-slate-500">${escapeHtml(v.id)} · ${escapeHtml(v.contactName)}</p>
                      </td>
                      <td>${renderProductChips(products, 2)}</td>
                      <td class="text-xs text-slate-600">
                        <p class="font-medium text-slate-800">${escapeHtml(v.location || '—')}</p>
                        <p class="font-mono text-slate-500">Score: ${Number(v.overallScore || v.rating || 0).toFixed(1)}% · ${escapeHtml(trend.label)}</p>
                      </td>
                      <td>${renderStatusBadge(v.status)}</td>
                      <td class="text-right">
                        <div class="inline-flex items-center gap-2">
                          <button type="button" data-vendor-dossier="${escapeHtml(v.id)}" class="btn btn-sm btn-outline">
                            ${icon('history', 'icon-sm')}
                            <span>History</span>
                          </button>
                          ${
                            v.status === 'Under Review'
                              ? `<button type="button" data-approve-vendor="${escapeHtml(v.id)}" class="btn btn-sm btn-emerald">
                                  ${icon('check-circle-2', 'icon-sm')}
                                  <span>Approve</span>
                                </button>`
                              : ''
                          }
                        </div>
                      </td>
                    </tr>
                  `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindChartTooltips(root);
      root.querySelectorAll('[data-vendor-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openVendorDossierModal(btn.getAttribute('data-vendor-dossier'));
        });
      });
      root.querySelectorAll('[data-approve-vendor]').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.updateVendor(btn.getAttribute('data-approve-vendor'), { status: 'Active' });
          rerender();
        });
      });
    },
  };
}

/* 2. VENDOR MANAGEMENT (Manage/Approve/Edit/Delete + Vendor History & Products Dossier) */
export function renderVendorManagementPage({ rerender }) {
  const { vendors, purchaseOrders } = store.snapshot;
  const { search, status } = uiState.vendors;
  const q = search.trim().toLowerCase();

  const filtered = vendors.filter((v) => {
    const matchesStatus = status === 'All' || v.status === status;
    const productsText = getVendorUsualProducts(v, purchaseOrders).join(' ').toLowerCase();
    const matchesSearch =
      !q ||
      v.name.toLowerCase().includes(q) ||
      v.id.toLowerCase().includes(q) ||
      (v.location || '').toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      v.contactName.toLowerCase().includes(q) ||
      productsText.includes(q);
    return matchesStatus && matchesSearch;
  });

  const openEditVendorModal = (vendor) => {
    const productsStr = getVendorUsualProducts(vendor, purchaseOrders).join(', ');
    openModal({
      title: `Manage Vendor · ${vendor.id}`,
      subtitle: 'Update supplier approval status, usual delivered products, payment terms, and contact details.',
      bodyHtml: `
        <form id="edit-vendor-form" class="space-y-4">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Vendor Name</label>
              <input name="name" type="text" required value="${escapeHtml(vendor.name)}" class="input" />
            </div>
            <div>
              <label class="field-label">Category</label>
              <select name="category" class="select">
                ${[
                  'Industrial & Logistics',
                  'Wholesale & Trading',
                  'Manufacturing & Assembly',
                  'Hardware & Equipment',
                  'Precision Components',
                  'Packaging & Supply',
                  'Logistics & Distribution',
                  'Facilities & Services',
                ]
                  .map(
                    (c) => `<option ${vendor.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div>
              <label class="field-label">Contact Person</label>
              <input name="contactName" type="text" required value="${escapeHtml(vendor.contactName)}" class="input" />
            </div>
            <div>
              <label class="field-label">Location</label>
              <input name="location" type="text" required value="${escapeHtml(vendor.location || '')}" class="input" />
            </div>
            <div>
              <label class="field-label">Contact Email</label>
              <input name="email" type="email" required value="${escapeHtml(vendor.email)}" class="input" />
            </div>
            <div>
              <label class="field-label">Phone</label>
              <input name="phone" type="text" required value="${escapeHtml(vendor.phone)}" class="input" />
            </div>
            <div>
              <label class="field-label">GSTIN / Tax ID</label>
              <input name="taxId" type="text" required value="${escapeHtml(vendor.taxId)}" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Payment Terms</label>
              <select name="paymentTerms" class="select">
                ${['Net 15', 'Net 30', 'Net 45', 'Net 60']
                  .map((t) => `<option value="${t}" ${vendor.paymentTerms === t ? 'selected' : ''}>${t}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Usual Products Delivered (comma-separated)</label>
              <input name="usualProducts" type="text" value="${escapeHtml(productsStr)}" placeholder="e.g., Industrial Fasteners, Dock Safety Kits" class="input" />
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Account Status</label>
              <select name="status" class="select">
                ${['Active', 'Inactive', 'Under Review', 'Suspended']
                  .map((s) => `<option value="${s}" ${vendor.status === s ? 'selected' : ''}>${s}</option>`)
                  .join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="field-label">Headquarters Address</label>
            <input name="address" type="text" required value="${escapeHtml(vendor.address)}" class="input" />
          </div>
          <div class="modal-footer">
            <button type="button" id="edit-vendor-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-primary">Save Vendor Changes</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#edit-vendor-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#edit-vendor-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.updateVendor(vendor.id, {
            name: String(fd.get('name') || ''),
            category: String(fd.get('category') || ''),
            contactName: String(fd.get('contactName') || ''),
            location: String(fd.get('location') || ''),
            email: String(fd.get('email') || ''),
            phone: String(fd.get('phone') || ''),
            taxId: String(fd.get('taxId') || ''),
            paymentTerms: String(fd.get('paymentTerms') || 'Net 30'),
            usualProducts: String(fd.get('usualProducts') || ''),
            status: String(fd.get('status') || 'Active'),
            address: String(fd.get('address') || ''),
          });
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      ${renderDataTable({
        tableId: 'vendors',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search vendor ID, name, location, contact, or product...',
        filterOptions: ['All', 'Active', 'Inactive', 'Under Review', 'Suspended'],
        activeFilter: status,
        emptyTitle: 'No registered vendors found',
        emptyDescription:
          'Vendors appear here once they register via the Vendor Portal. You can review, approve, update, or remove supplier accounts here.',
        emptyActionHtml: `<button type="button" id="clear-vendor-filters" class="btn btn-md btn-outline">Clear Filters</button>`,
        columns: [
          {
            header: 'Vendor ID',
            render: (v) => `<span class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(v.id)}</span>`,
          },
          {
            header: 'Vendor Name',
            render: (v) => `
              <div>
                <p class="font-semibold text-slate-900">${escapeHtml(v.name)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(v.category)} · ${escapeHtml(v.location || '—')}</p>
              </div>
            `,
          },
          {
            header: 'Usually Delivers (Products)',
            render: (v) => renderProductChips(getVendorUsualProducts(v, purchaseOrders), 2),
          },
          {
            header: 'Contact Person',
            render: (v) => `
              <div>
                <p class="text-slate-800">${escapeHtml(v.contactName)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(v.email)}</p>
              </div>
            `,
          },
          {
            header: 'Rating & Trend',
            align: 'right',
            render: (v) => {
              const trend = getPerformanceTrendInfo(v);
              return `
                <div>
                  <span class="font-mono font-semibold text-slate-900 tabular-nums">${v.rating ?? Math.round(v.overallScore)}%</span>
                  <p class="font-mono text-[11px] ${trend.tone === 'emerald' ? 'text-emerald-700' : trend.tone === 'red' ? 'text-red-600' : 'text-slate-500'}">${escapeHtml(trend.label)}</p>
                </div>
              `;
            },
          },
          {
            header: 'Status',
            render: (v) => renderStatusBadge(v.status),
          },
          {
            header: 'Actions',
            align: 'right',
            render: (v) => `
              <div class="inline-flex items-center gap-2">
                <button type="button" data-vendor-dossier="${escapeHtml(v.id)}" class="btn btn-xs btn-outline">
                  ${icon('history', 'icon-sm')}
                  <span>History &amp; Products</span>
                </button>
                ${
                  v.status === 'Under Review'
                    ? `<button type="button" data-approve-id="${escapeHtml(v.id)}" class="btn btn-xs btn-emerald">
                        ${icon('check-circle-2', 'icon-sm')}
                        <span>Approve</span>
                      </button>`
                    : ''
                }
                <button type="button" data-edit-id="${escapeHtml(v.id)}" aria-label="Edit ${escapeHtml(v.name)}" class="btn-icon edit">
                  ${icon('edit-2', 'icon-md')}
                </button>
                <button type="button" data-delete-id="${escapeHtml(v.id)}" aria-label="Delete ${escapeHtml(v.name)}" class="btn-icon delete">
                  ${icon('trash-2', 'icon-md')}
                </button>
              </div>
            `,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.vendors, rerender);
      root.querySelector('#clear-vendor-filters')?.addEventListener('click', () => {
        uiState.vendors.search = '';
        uiState.vendors.status = 'All';
        rerender();
      });
      root.querySelectorAll('[data-vendor-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openVendorDossierModal(btn.getAttribute('data-vendor-dossier'));
        });
      });
      root.querySelectorAll('[data-approve-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.updateVendor(btn.getAttribute('data-approve-id'), { status: 'Active' });
          rerender();
        });
      });
      root.querySelectorAll('[data-edit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = vendors.find((item) => item.id === btn.getAttribute('data-edit-id'));
          if (v) openEditVendorModal(v);
        });
      });
      root.querySelectorAll('[data-delete-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = vendors.find((item) => item.id === btn.getAttribute('data-delete-id'));
          if (!v) return;
          openConfirmDialog({
            title: 'Delete Vendor Record',
            message: `Remove ${v.name} (${v.id}) from the approved supplier directory? Historical purchase orders and invoices will remain archived for audit compliance.`,
            confirmLabel: 'Delete Vendor',
            onConfirm: () => {
              store.deleteVendor(v.id);
              rerender();
            },
          });
        });
      });
    },
  };
}

/* 3. PURCHASE ORDERS */
export function renderPurchaseOrderManagementPage({ rerender }) {
  const { vendors, purchaseOrders } = store.snapshot;
  const { search, status } = uiState.pos;
  const q = search.trim().toLowerCase();

  const filtered = purchaseOrders.filter((po) => {
    const matchesStatus = status === 'All' || po.status === status;
    const matchesSearch =
      !q ||
      po.id.toLowerCase().includes(q) ||
      po.title.toLowerCase().includes(q) ||
      po.vendorName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openCreatePOModal = () => {
    let draftItems = [{ id: 'new-1', sku: 'SKU-100', description: '', quantity: 10, unitPrice: 250 }];

    const renderLines = (container) => {
      container.innerHTML = draftItems
        .map(
          (item, idx) => `
        <div class="po-line-row">
          <input type="text" required placeholder="SKU" value="${escapeHtml(item.sku)}" data-item-idx="${idx}" data-item-field="sku" class="col-span-12 sm-col-span-2 input font-mono text-xs" style="padding:0.375rem 0.625rem;" />
          <input type="text" required placeholder="Item description" value="${escapeHtml(item.description)}" data-item-idx="${idx}" data-item-field="description" class="col-span-12 sm-col-span-5 input text-xs" style="padding:0.375rem 0.625rem;" />
          <input type="number" min="1" required value="${item.quantity}" data-item-idx="${idx}" data-item-field="quantity" class="col-span-5 sm-col-span-2 input font-mono text-xs" style="padding:0.375rem 0.625rem;" />
          <input type="number" min="1" required value="${item.unitPrice}" data-item-idx="${idx}" data-item-field="unitPrice" class="col-span-5 sm-col-span-2 input font-mono text-xs" style="padding:0.375rem 0.625rem;" />
          <button type="button" data-remove-idx="${idx}" ${draftItems.length <= 1 ? 'disabled' : ''} aria-label="Remove item" class="col-span-2 sm-col-span-1 flex justify-center btn-icon delete" style="${draftItems.length <= 1 ? 'opacity:0.35;cursor:not-allowed;' : ''}">
            ${icon('trash-2', 'icon-md')}
          </button>
        </div>
      `
        )
        .join('');

      const totalEl = document.getElementById('po-draft-total');
      if (totalEl) {
        const total = draftItems.reduce((s, it) => s + Number(it.quantity) * Number(it.unitPrice), 0);
        totalEl.textContent = formatCurrency(total);
      }

      container.querySelectorAll('[data-item-field]').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          const idx = Number(e.target.getAttribute('data-item-idx'));
          const field = e.target.getAttribute('data-item-field');
          draftItems[idx][field] =
            field === 'quantity' || field === 'unitPrice' ? Number(e.target.value) : e.target.value;
          const totalElNow = document.getElementById('po-draft-total');
          if (totalElNow) {
            const total = draftItems.reduce((s, it) => s + Number(it.quantity) * Number(it.unitPrice), 0);
            totalElNow.textContent = formatCurrency(total);
          }
        });
      });

      container.querySelectorAll('[data-remove-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (draftItems.length <= 1) return;
          const idx = Number(btn.getAttribute('data-remove-idx'));
          draftItems = draftItems.filter((_, i) => i !== idx);
          renderLines(container);
        });
      });
    };

    openModal({
      title: 'Create Purchase Order',
      subtitle: "Issue a new order directly to an approved supplier's Vendor Portal.",
      size: 'xl',
      bodyHtml: `
        <form id="create-po-form" class="space-y-5">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Select Vendor</label>
              ${
                vendors.length === 0
                  ? `<p class="alert alert-amber">No vendors registered yet. Vendors must register via the Vendor Portal first.</p>`
                  : `<select name="vendorId" class="select">
                      ${vendors
                        .map(
                          (v) =>
                            `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} (${escapeHtml(v.paymentTerms)}${v.status !== 'Active' ? ` · ${escapeHtml(v.status)}` : ''})</option>`
                        )
                        .join('')}
                    </select>`
              }
            </div>
            <div>
              <label class="field-label">Expected Delivery Date</label>
              <input name="expectedDeliveryDate" type="date" required value="2026-12-22" class="input" />
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Order Title / Scope</label>
              <input name="title" type="text" required placeholder="e.g., Q4 Regional Warehouse Forklift Maintenance & Parts" class="input" />
            </div>
          </div>

          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-xs font-semibold text-slate-700">Line Items</p>
              <button type="button" id="po-add-line-btn" class="btn-link-blue">
                ${icon('plus', 'icon-sm')}
                <span>Add Item</span>
              </button>
            </div>
            <div id="po-lines-container" class="space-y-2"></div>
          </div>

          <div>
            <label class="field-label">Delivery &amp; Compliance Notes</label>
            <textarea name="notes" rows="2" placeholder="Receiving dock instructions, SLA requirements..." class="textarea"></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
            <div>
              <p class="text-xs text-slate-500">Total Purchase Order Value</p>
              <p id="po-draft-total" class="font-display text-xl font-bold text-slate-900 tabular-nums">${formatCurrency(2500)}</p>
            </div>
            <div class="flex gap-3">
              <button type="button" id="create-po-cancel" class="btn btn-md btn-outline">Cancel</button>
              <button type="submit" ${vendors.length === 0 ? 'disabled' : ''} class="btn btn-md btn-primary">Issue Purchase Order</button>
            </div>
          </div>
        </form>
      `,
      onMount: (slot) => {
        const linesContainer = slot.querySelector('#po-lines-container');
        renderLines(linesContainer);

        slot.querySelector('#po-add-line-btn')?.addEventListener('click', () => {
          draftItems.push({
            id: `new-${Date.now()}`,
            sku: `SKU-${100 + draftItems.length * 15}`,
            description: '',
            quantity: 1,
            unitPrice: 100,
          });
          renderLines(linesContainer);
        });

        slot.querySelector('#create-po-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#create-po-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const targetVendorId = String(fd.get('vendorId') || vendors[0]?.id || '');
          if (!targetVendorId) return;
          const vendor = vendors.find((v) => v.id === targetVendorId);
          store.createPurchaseOrder({
            vendorId: targetVendorId,
            title: String(fd.get('title') || ''),
            category: vendor?.category || 'General Procurement',
            expectedDeliveryDate: String(fd.get('expectedDeliveryDate') || ''),
            notes: String(fd.get('notes') || ''),
            items: draftItems,
          });
          closeModal();
          rerender();
        });
      },
    });
  };

  const openPODetailModal = (po) => {
    openModal({
      title: `${po.id} · ${po.title}`,
      subtitle: `${po.vendorName} · Issued ${formatDate(po.issueDate)}`,
      bodyHtml: `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-slate-50 p-3.5">
            <div>
              <p class="text-xs text-slate-500">Expected Delivery</p>
              <p class="text-sm font-semibold text-slate-900 tabular-nums">${formatDate(po.expectedDeliveryDate)}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">Total Value</p>
              <p class="font-mono text-sm font-bold text-slate-900 tabular-nums">${formatCurrency(po.totalAmount)}</p>
            </div>
            ${renderStatusBadge(po.status)}
          </div>
          <div class="table-scroll rounded-lg border">
            <table class="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Description</th>
                  <th class="text-right">Qty</th>
                  <th class="text-right">Unit Price</th>
                  <th class="text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${po.items
                  .map(
                    (it) => `
                  <tr>
                    <td class="font-mono text-xs text-slate-600">${escapeHtml(it.sku)}</td>
                    <td class="text-slate-800">${escapeHtml(it.description)}</td>
                    <td class="text-right font-mono tabular-nums">${it.quantity}</td>
                    <td class="text-right font-mono tabular-nums">${formatCurrency(it.unitPrice)}</td>
                    <td class="text-right font-mono font-semibold tabular-nums">${formatCurrency(it.quantity * it.unitPrice)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          ${
            po.vendorResponseNote
              ? `<div class="rounded-lg border bg-slate-50 p-3.5 text-xs text-slate-700">
                  <span class="font-semibold text-slate-900">Vendor Response: </span>${escapeHtml(po.vendorResponseNote)}
                </div>`
              : ''
          }
        </div>
      `,
    });
  };

  const html = `
    <div class="space-y-6">
      ${renderDataTable({
        tableId: 'pos',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search PO ID, vendor, or title...',
        filterOptions: ['All', 'Pending', 'Processing', 'In Transit', 'Delayed', 'Delivered', 'Closed'],
        activeFilter: status,
        rightActionsHtml: `
          <button type="button" id="open-create-po-btn" class="btn btn-md btn-primary">
            ${icon('plus', 'icon-md')}
            <span>Create Purchase Order</span>
          </button>
        `,
        columns: [
          {
            header: 'PO ID',
            render: (po) => `<span class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(po.id)}</span>`,
          },
          {
            header: 'Vendor',
            render: (po) => `
              <div>
                <p class="font-medium text-slate-900">${escapeHtml(po.vendorName)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(po.title)}</p>
              </div>
            `,
          },
          {
            header: 'Order Date',
            render: (po) => `<span class="tabular-nums text-slate-700">${formatDate(po.issueDate)}</span>`,
          },
          {
            header: 'Expected Delivery',
            render: (po) => `<span class="tabular-nums text-slate-800">${formatDate(po.expectedDeliveryDate)}</span>`,
          },
          {
            header: 'Order Amount',
            align: 'right',
            render: (po) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrency(po.totalAmount)}</span>`,
          },
          {
            header: 'Status',
            render: (po) => renderStatusBadge(po.status),
          },
          {
            header: 'Details',
            align: 'right',
            render: (po) => `
              <button type="button" data-view-po="${escapeHtml(po.id)}" class="btn btn-sm btn-outline">
                ${icon('eye', 'icon-sm')}
                <span>View</span>
              </button>
            `,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.pos, rerender);
      root.querySelector('#open-create-po-btn')?.addEventListener('click', openCreatePOModal);
      root.querySelectorAll('[data-view-po]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = purchaseOrders.find((p) => p.id === btn.getAttribute('data-view-po'));
          if (po) openPODetailModal(po);
        });
      });
    },
  };
}

/* 4. DELIVERY TRACKING + VENDOR DELIVERY HISTORY & USUAL PRODUCTS */
export function renderDeliveryTrackingPage({ rerender }) {
  const { snapshot, comparisonProfiles } = store;
  const { deliveries, vendors, purchaseOrders } = snapshot;
  const { search, status } = uiState.deliveries;
  const q = search.trim().toLowerCase();

  const filtered = deliveries.filter((d) => {
    const matchesStatus = status === 'All' || d.status === status;
    const matchesSearch =
      !q ||
      d.poId.toLowerCase().includes(q) ||
      d.trackingNumber.toLowerCase().includes(q) ||
      d.vendorName.toLowerCase().includes(q) ||
      d.carrier.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const selectedVendorId = uiState.deliveryHistoryVendor || 'All';
  const selectedVendorObj = vendors.find((v) => v.id === selectedVendorId) || null;
  const historyVendors = selectedVendorObj ? [selectedVendorObj] : vendors;
  const combinedHistory = historyVendors
    .flatMap((v) =>
      getVendorDeliveryHistory(v, snapshot, comparisonProfiles).map((row) => ({
        ...row,
        vendorId: v.id,
        vendorName: v.name,
      }))
    )
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const openTimelineModal = (del) => {
    openModal({
      title: `Shipment Timeline · ${del.trackingNumber}`,
      subtitle: `${del.vendorName} · ${del.carrier} (${del.poId})`,
      bodyHtml: `
        <div class="space-y-4">
          <div class="flex items-center justify-between rounded-lg border bg-slate-50 p-3.5">
            <div>
              <p class="text-xs text-slate-500">Current Status</p>
              <p class="text-sm font-semibold text-slate-900 mt-0.5">ETA ${formatDate(del.estimatedArrival)}</p>
            </div>
            ${renderStatusBadge(del.status)}
          </div>
          ${
            del.delayReason
              ? `<div class="alert alert-red"><span class="font-semibold">Exception Notice: </span>${escapeHtml(del.delayReason)}</div>`
              : ''
          }
          <div class="space-y-3 pt-1">
            ${del.milestones
              .map(
                (m) => `
              <div class="flex items-start gap-3 rounded-lg border p-3.5">
                <div class="stat-icon accent-blue" style="width:2rem;height:2rem;">${icon('map-pin', 'icon-md')}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-sm font-semibold text-slate-900">${escapeHtml(m.location)}</p>
                    <span class="font-mono text-xs text-slate-500 tabular-nums">${escapeHtml(m.timestamp)}</span>
                  </div>
                  <p class="mt-1 text-xs text-slate-600">${escapeHtml(m.note)}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `,
    });
  };

  const html = `
    <div class="space-y-6">
      ${renderDataTable({
        tableId: 'deliveries',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search PO, tracking #, carrier, or vendor...',
        filterOptions: ['All', 'Scheduled', 'In Transit', 'Delayed', 'Delivered'],
        activeFilter: status,
        columns: [
          {
            header: 'Shipment / PO',
            render: (d) => `
              <div>
                <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(d.id)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(d.poId)}</p>
              </div>
            `,
          },
          {
            header: 'Vendor & Carrier',
            render: (d) => `
              <div>
                <p class="font-medium text-slate-900">${escapeHtml(d.vendorName)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(d.carrier)} · <span class="font-mono">${escapeHtml(d.trackingNumber)}</span></p>
              </div>
            `,
          },
          {
            header: 'Estimated Arrival',
            render: (d) => `
              <div>
                <p class="text-slate-800 tabular-nums">${formatDate(d.estimatedArrival)}</p>
                <p class="text-xs text-slate-500">Dispatched ${formatDate(d.dispatchDate)}</p>
              </div>
            `,
          },
          {
            header: 'Transit Status',
            render: (d) => renderStatusBadge(d.status),
          },
          {
            header: 'Milestones',
            align: 'right',
            render: (d) => `
              <button type="button" data-track-id="${escapeHtml(d.id)}" class="btn btn-sm btn-outline">
                ${icon('truck', 'icon-sm')}
                <span>Track (${d.milestones.length})</span>
              </button>
            `,
          },
        ],
      })}

      <!-- Vendor Delivery History & Usual Supplied Products -->
      <div class="card card-overflow">
        <div class="card-header-bordered lg-flex-row">
          <div>
            <h2 class="section-title">Vendor Delivery History &amp; Usual Delivered Products</h2>
            <p class="section-subtitle">
              Inspect past shipments, schedule adherence, quality pass rates, and what products each supplier regularly delivers
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="del-history-vendor-select" class="select text-xs font-medium" style="width:auto;max-width:100%;padding:0.4rem 0.75rem;">
              <option value="All" ${selectedVendorId === 'All' ? 'selected' : ''}>All Vendors (${vendors.length})</option>
              ${vendors
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v.id)}" ${selectedVendorId === v.id ? 'selected' : ''}>${escapeHtml(v.id)} · ${escapeHtml(v.name)}</option>`
                )
                .join('')}
            </select>
            ${
              selectedVendorObj
                ? `<button type="button" id="del-open-dossier-btn" class="btn btn-sm btn-primary">
                    ${icon('history', 'icon-sm')}
                    <span>Full Vendor Dossier</span>
                  </button>`
                : ''
            }
          </div>
        </div>

        ${
          selectedVendorObj
            ? `<div class="border-b bg-slate-50 px-5 py-3.5 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-xs font-semibold text-slate-800">
                    Products Usually Delivered by ${escapeHtml(selectedVendorObj.name)}
                  </p>
                  <span class="font-mono text-xs text-slate-500">
                    On-Time SLA: ${selectedVendorObj.onTimeRate}% · QA: ${selectedVendorObj.qualityScore}%
                  </span>
                </div>
                ${renderProductChips(getVendorUsualProducts(selectedVendorObj, purchaseOrders), 10)}
              </div>`
            : ''
        }

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date / Ref</th>
                <th>Vendor</th>
                <th>Products Delivered</th>
                <th>Receiving Facility / Client</th>
                <th>Outcome &amp; Variance</th>
                <th class="text-right">QA</th>
                <th class="text-right">Value</th>
                <th class="text-right">Dossier</th>
              </tr>
            </thead>
            <tbody>
              ${
                combinedHistory.length === 0
                  ? `<tr><td colspan="8" class="py-8 text-center text-xs text-slate-500">No historical delivery records available yet.</td></tr>`
                  : combinedHistory
                      .map(
                        (row) => `
                    <tr>
                      <td class="whitespace-nowrap">
                        <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${formatDate(row.date)}</p>
                        <p class="font-mono text-xs text-slate-500">${escapeHtml(row.poRef)}</p>
                      </td>
                      <td>
                        <p class="font-medium text-slate-900">${escapeHtml(row.vendorName)}</p>
                        <p class="text-xs text-slate-500">${escapeHtml(row.carrier)}</p>
                      </td>
                      <td>
                        <p class="font-medium text-slate-800">${escapeHtml(row.productsDelivered)}</p>
                        <p class="text-xs text-slate-500">${escapeHtml(row.quantitySummary || '')}</p>
                      </td>
                      <td class="text-xs text-slate-600">${escapeHtml(row.clientOrFacility)}</td>
                      <td class="whitespace-nowrap">
                        <div class="space-y-1">
                          ${renderStatusBadge(row.outcome)}
                          <div>${renderVarianceLabel(row.daysVariance, row.outcome)}</div>
                        </div>
                      </td>
                      <td class="text-right font-mono font-semibold tabular-nums">${row.qualityRating != null ? `${row.qualityRating}%` : '—'}</td>
                      <td class="text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">${row.contractValue ? formatCurrency(row.contractValue) : '—'}</td>
                      <td class="text-right">
                        <button type="button" data-vendor-dossier="${escapeHtml(row.vendorId)}" class="btn btn-xs btn-outline">
                          ${icon('eye', 'icon-xs')}
                          <span>Profile</span>
                        </button>
                      </td>
                    </tr>
                  `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.deliveries, rerender);
      root.querySelectorAll('[data-track-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const del = deliveries.find((d) => d.id === btn.getAttribute('data-track-id'));
          if (del) openTimelineModal(del);
        });
      });
      root.querySelector('#del-history-vendor-select')?.addEventListener('change', (e) => {
        uiState.deliveryHistoryVendor = e.target.value;
        rerender();
      });
      root.querySelector('#del-open-dossier-btn')?.addEventListener('click', () => {
        if (selectedVendorObj) openVendorDossierModal(selectedVendorObj.id);
      });
      root.querySelectorAll('[data-vendor-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openVendorDossierModal(btn.getAttribute('data-vendor-dossier'));
        });
      });
    },
  };
}

/* 5. GOODS RECEIPT & QA */
export function renderGoodsReceiptPage({ rerender }) {
  const { grns, purchaseOrders } = store.snapshot;
  const { search, status } = uiState.grns;
  const q = search.trim().toLowerCase();

  const inspectablePOs = purchaseOrders.filter((po) =>
    ['Pending', 'Processing', 'Accepted', 'In Transit', 'Delayed', 'Delivered'].includes(po.status)
  );

  const filtered = grns.filter((g) => {
    const matchesStatus = status === 'All' || g.inspectionStatus === status;
    const matchesSearch =
      !q ||
      g.id.toLowerCase().includes(q) ||
      g.poId.toLowerCase().includes(q) ||
      g.vendorName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openLogGRNModal = () => {
    const firstPO = inspectablePOs[0];
    const defaultQty = firstPO ? firstPO.items.reduce((s, i) => s + Number(i.quantity), 0) : 10;

    openModal({
      title: 'Record Goods Receipt & Quality Inspection',
      subtitle: 'Verified accepted quantities automatically update 3-way invoice matching.',
      bodyHtml: `
        <form id="grn-form" class="space-y-4">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Purchase Order</label>
              ${
                inspectablePOs.length === 0
                  ? `<p class="alert alert-amber">No active or delivered Purchase Orders available for inspection yet.</p>`
                  : `<select id="grn-po-select" name="poId" class="select">
                      ${inspectablePOs
                        .map(
                          (po) =>
                            `<option value="${escapeHtml(po.id)}">${escapeHtml(po.id)} — ${escapeHtml(po.vendorName)}</option>`
                        )
                        .join('')}
                    </select>`
              }
            </div>
            <div>
              <label class="field-label">QA Inspector</label>
              <input name="inspectorName" type="text" required value="Vikram Rao" class="input" />
            </div>
            <div>
              <label class="field-label">Received Qty</label>
              <input id="grn-received" name="receivedQty" type="number" min="0" required value="${defaultQty}" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Accepted Qty</label>
              <input id="grn-accepted" name="acceptedQty" type="number" min="0" required value="${defaultQty}" class="input font-mono" />
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Inspection Status</label>
              <select name="inspectionStatus" class="select">
                <option value="Passed">Passed — 100% Accepted</option>
                <option value="Partial">Partial — Some Units Defective</option>
                <option value="Failed">Failed — Rejected Delivery</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label">Quality Inspection Notes</label>
            <textarea name="notes" rows="3" required placeholder="Document condition, packaging integrity, or serial defects..." class="textarea"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" id="grn-cancel-btn" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" ${inspectablePOs.length === 0 ? 'disabled' : ''} class="btn btn-md btn-primary">Save GRN Inspection</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        const receivedEl = slot.querySelector('#grn-received');
        const acceptedEl = slot.querySelector('#grn-accepted');
        const clearQtyValidity = () => acceptedEl?.setCustomValidity('');
        receivedEl?.addEventListener('input', clearQtyValidity);
        acceptedEl?.addEventListener('input', clearQtyValidity);

        slot.querySelector('#grn-po-select')?.addEventListener('change', (e) => {
          const po = purchaseOrders.find((p) => p.id === e.target.value);
          if (po) {
            const total = po.items.reduce((s, i) => s + Number(i.quantity), 0);
            receivedEl.value = total;
            acceptedEl.value = total;
            clearQtyValidity();
          }
        });
        slot.querySelector('#grn-cancel-btn')?.addEventListener('click', closeModal);
        slot.querySelector('#grn-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const receivedQty = Number(fd.get('receivedQty') || 0);
          const acceptedQty = Number(fd.get('acceptedQty') || 0);
          if (acceptedQty > receivedQty) {
            acceptedEl?.setCustomValidity('Accepted quantity cannot exceed received quantity.');
            acceptedEl?.reportValidity();
            return;
          }
          store.logGoodsReceipt({
            poId: String(fd.get('poId') || ''),
            inspectorName: String(fd.get('inspectorName') || ''),
            receivedQty,
            acceptedQty,
            inspectionStatus: String(fd.get('inspectionStatus') || 'Passed'),
            notes: String(fd.get('notes') || ''),
          });
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      ${renderDataTable({
        tableId: 'grns',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search GRN ID, PO number, or vendor...',
        filterOptions: ['All', 'Passed', 'Partial', 'Failed'],
        activeFilter: status,
        rightActionsHtml: `
          <button type="button" id="open-log-grn-btn" class="btn btn-md btn-primary">
            ${icon('clipboard-plus', 'icon-md')}
            <span>Log Goods Receipt</span>
          </button>
        `,
        columns: [
          {
            header: 'GRN / PO',
            render: (g) => `
              <div>
                <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(g.id)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(g.poId)}</p>
              </div>
            `,
          },
          {
            header: 'Vendor & Inspector',
            render: (g) => `
              <div>
                <p class="font-medium text-slate-900">${escapeHtml(g.vendorName)}</p>
                <p class="text-xs text-slate-500">Inspected by ${escapeHtml(g.inspectorName)} · ${formatDate(g.receivedDate)}</p>
              </div>
            `,
          },
          {
            header: 'Accepted / Received',
            align: 'right',
            render: (g) => `
              <span class="font-mono text-xs text-slate-800 tabular-nums">
                ${g.acceptedQty} / ${g.receivedQty} units
                ${g.rejectedQty > 0 ? `<span class="block text-red-600">${g.rejectedQty} rejected</span>` : ''}
              </span>
            `,
          },
          {
            header: 'Accepted Value',
            align: 'right',
            render: (g) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrency(g.acceptedValue)}</span>`,
          },
          {
            header: 'QA Result',
            render: (g) => renderStatusBadge(g.inspectionStatus),
          },
          {
            header: 'Inspection Notes',
            render: (g) => `<p class="text-xs text-slate-600" style="max-width:20rem;">${escapeHtml(g.notes)}</p>`,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.grns, rerender);
      root.querySelector('#open-log-grn-btn')?.addEventListener('click', openLogGRNModal);
    },
  };
}

/* 6. VENDOR PERFORMANCE & POST-DEAL RATINGS */
export function renderVendorPerformancePage({ rerender }) {
  const { vendors, purchaseOrders, dealRatings } = store.snapshot;
  const { search, status } = uiState.perf;
  const q = search.trim().toLowerCase();

  const completedDeals = purchaseOrders.filter((po) => po.status === 'Closed' || po.status === 'Delivered');

  const vendorRatingStats = new Map();
  for (const v of vendors) {
    const ratings = dealRatings.filter((r) => r.vendorId === v.id);
    if (ratings.length > 0) {
      const avg = ratings.reduce((s, r) => s + r.overallRating, 0) / ratings.length;
      vendorRatingStats.set(v.id, { avg: Number(avg.toFixed(1)), count: ratings.length });
    }
  }

  const rankedVendors = [...vendors].sort((a, b) => b.overallScore - a.overallScore);
  const rankMap = new Map(rankedVendors.map((v, idx) => [v.id, idx + 1]));

  const selectedPerfVendor =
    rankedVendors.find((v) => v.id === uiState.perfTrendVendorId) || rankedVendors[0] || null;
  const selectedPrevPerf = selectedPerfVendor ? getVendorPreviousPerformance(selectedPerfVendor) : [];
  const selectedUsualProducts = selectedPerfVendor
    ? getVendorUsualProducts(selectedPerfVendor, purchaseOrders)
    : [];
  const selectedDeliveryHist = selectedPerfVendor
    ? getVendorDeliveryHistory(selectedPerfVendor, store.snapshot, store.comparisonProfiles).slice(0, 3)
    : [];
  const selectedTrend = selectedPerfVendor ? getPerformanceTrendInfo(selectedPerfVendor) : null;

  const chartData = vendors.map((v) => ({
    name: v.shortName || v.name,
    onTimeRate: v.onTimeRate,
    qualityScore: v.qualityScore,
    fulfilmentRate: v.fulfilmentRate ?? 0,
    invoiceAccuracy: v.invoiceAccuracy,
    overallScore: v.overallScore,
  }));

  const filtered = rankedVendors.filter((v) => {
    const matchesStatus = status === 'All' || v.status === status;
    const productsText = getVendorUsualProducts(v, purchaseOrders).join(' ').toLowerCase();
    const matchesSearch =
      !q ||
      v.name.toLowerCase().includes(q) ||
      (v.location || '').toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      productsText.includes(q);
    return matchesStatus && matchesSearch;
  });

  const openRatingModal = (po) => {
    const existing = dealRatings.find((r) => r.poId === po.id);
    const ratingsState = {
      deliveryRating: existing?.deliveryRating ?? 5,
      qualityRating: existing?.qualityRating ?? 5,
      communicationRating: existing?.communicationRating ?? 5,
      pricingRating: existing?.pricingRating ?? 5,
    };

    const refreshStarsInModal = (slot) => {
      slot.querySelector('#star-pickers-host').innerHTML = `
        ${renderStarPicker('deliveryRating', 'Delivery Timeliness', ratingsState.deliveryRating)}
        ${renderStarPicker('qualityRating', 'Product / Service Quality', ratingsState.qualityRating)}
        ${renderStarPicker('communicationRating', 'Communication & Updates', ratingsState.communicationRating)}
        ${renderStarPicker('pricingRating', 'Pricing & Value', ratingsState.pricingRating)}
      `;
      const avg =
        (ratingsState.deliveryRating +
          ratingsState.qualityRating +
          ratingsState.communicationRating +
          ratingsState.pricingRating) /
        4;
      slot.querySelector('#rating-computed-avg').textContent = `${avg.toFixed(1)} / 5.0 ★`;

      slot.querySelectorAll('[data-star-field]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const field = btn.getAttribute('data-star-field');
          const val = Number(btn.getAttribute('data-star-value'));
          ratingsState[field] = val;
          refreshStarsInModal(slot);
        });
      });
    };

    openModal({
      title: `Rate Vendor After Deal · ${po.id}`,
      subtitle: `${po.vendorName} · ${po.title} (${formatCurrency(po.totalAmount)})`,
      size: 'md',
      bodyHtml: `
        <form id="deal-rating-form" class="space-y-4">
          <div id="star-pickers-host" class="space-y-2.5"></div>
          <label class="flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input name="wouldRehire" type="checkbox" ${(existing?.wouldRehire ?? true) ? 'checked' : ''} style="width:1rem;height:1rem;" />
            <span>Would partner with this vendor again on future orders</span>
          </label>
          <div>
            <label class="field-label">Post-Deal Feedback Summary</label>
            <textarea name="comment" rows="3" required placeholder="Summarize shipment condition, SLA adherence, and billing accuracy..." class="textarea">${escapeHtml(existing?.comment || '')}</textarea>
          </div>
          <div class="flex items-center justify-between pt-3 border-t">
            <div class="text-xs text-slate-500">
              Computed Overall:
              <span id="rating-computed-avg" class="font-mono font-bold text-slate-900">5.0 / 5.0 ★</span>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" id="rating-cancel-btn" class="btn btn-md btn-outline">Cancel</button>
              <button type="submit" class="btn btn-md btn-primary">Submit Deal Rating</button>
            </div>
          </div>
        </form>
      `,
      onMount: (slot) => {
        refreshStarsInModal(slot);
        slot.querySelector('#rating-cancel-btn')?.addEventListener('click', closeModal);
        slot.querySelector('#deal-rating-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.submitDealRating({
            poId: po.id,
            deliveryRating: ratingsState.deliveryRating,
            qualityRating: ratingsState.qualityRating,
            communicationRating: ratingsState.communicationRating,
            pricingRating: ratingsState.pricingRating,
            wouldRehire: Boolean(fd.get('wouldRehire')),
            comment: String(fd.get('comment') || ''),
          });
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      <div class="card card-p5">
        <div class="card-header">
          <div>
            <h2 class="section-title">Vendor Performance Chart &amp; Weighted Scoring</h2>
            <p class="section-subtitle">
              Formula: Score = (Delivery × 0.40) + (Quality × 0.30) + (Fulfilment × 0.20) + (Invoice Accuracy × 0.10)
            </p>
          </div>
          <span class="status-badge badge-blue">
            ${icon('award', 'icon-sm')}
            <span>${vendors.length} Ranked Vendors</span>
          </span>
        </div>
        <div class="mt-4 h-72 w-full">
          ${
            chartData.length === 0
              ? `<div class="empty-box h-full">
                  <p class="text-sm font-medium text-slate-700">No vendor scorecard data yet</p>
                  <p class="mt-1 text-xs text-slate-500">
                    Registered vendors appear here to compare delivery, quality, fulfilment, and invoice accuracy scores.
                  </p>
                </div>`
              : renderBarChartSvg({
                  data: chartData,
                  labelKey: 'name',
                  series: [
                    { key: 'onTimeRate', name: 'Delivery (40%)', color: '#2563EB', darkColor: '#60A5FA' },
                    { key: 'qualityScore', name: 'Quality (30%)', color: '#7C3AED', darkColor: '#A78BFA' },
                    { key: 'fulfilmentRate', name: 'Fulfilment (20%)', color: '#0284C7', darkColor: '#38BDF8' },
                    { key: 'invoiceAccuracy', name: 'Invoice Accuracy (10%)', color: '#D97706', darkColor: '#FBBF24' },
                    { key: 'overallScore', name: 'Overall Score', color: '#059669', darkColor: '#34D399' },
                  ],
                  domainMax: 100,
                  valueFormatter: (v) => `${v}%`,
                })
          }
        </div>
      </div>

      ${
        selectedPerfVendor
          ? `<div class="card card-p5 space-y-4">
              <div class="card-header">
                <div>
                  <h2 class="section-title">Previous Performance History &amp; Usual Products Inspector</h2>
                  <p class="section-subtitle">
                    Review historical quarterly SLA scores, past deliveries, and core products delivered by each vendor
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <select id="perf-trend-vendor-select" class="select text-xs font-medium" style="width:auto;max-width:100%;padding:0.4rem 0.75rem;">
                    ${rankedVendors
                      .map(
                        (v) =>
                          `<option value="${escapeHtml(v.id)}" ${v.id === selectedPerfVendor.id ? 'selected' : ''}>#${rankMap.get(v.id)} ${escapeHtml(v.name)} (${Number(v.overallScore || 0).toFixed(1)}%)</option>`
                      )
                      .join('')}
                  </select>
                  <button type="button" data-vendor-dossier="${escapeHtml(selectedPerfVendor.id)}" class="btn btn-sm btn-primary">
                    ${icon('history', 'icon-sm')}
                    <span>Open Full Dossier</span>
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 lg-grid-12 gap-6">
                <div class="lg-col-span-7 space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-slate-700">
                      Quarterly Performance Trend · ${escapeHtml(selectedPerfVendor.name)}
                    </p>
                    ${
                      selectedTrend
                        ? `<span class="status-badge badge-${selectedTrend.tone === 'emerald' ? 'emerald' : selectedTrend.tone === 'red' ? 'red' : 'slate'}">${escapeHtml(selectedTrend.label)}</span>`
                        : ''
                    }
                  </div>
                  <div class="h-60 w-full">
                    ${
                      selectedPrevPerf.length >= 2
                        ? renderLineChartSvg({
                            data: selectedPrevPerf,
                            labelKey: 'period',
                            series: [
                              { key: 'deliveryRate', name: 'Delivery (40%)', color: '#2563EB', darkColor: '#60A5FA' },
                              { key: 'qualityScore', name: 'Quality (30%)', color: '#7C3AED', darkColor: '#A78BFA' },
                              { key: 'fulfilmentRate', name: 'Fulfilment (20%)', color: '#0284C7', darkColor: '#38BDF8' },
                              { key: 'overallScore', name: 'Overall Score %', color: '#059669', darkColor: '#34D399' },
                            ],
                            domainMin: 50,
                            domainMax: 100,
                          })
                        : `<div class="empty-box h-full text-xs text-slate-500">
                            Historical quarterly trend populates after the vendor completes multiple procurement cycles.
                          </div>`
                    }
                  </div>
                </div>

                <div class="lg-col-span-5 space-y-3">
                  <div class="rounded-xl border bg-slate-50 p-3.5 space-y-2">
                    <p class="text-xs font-semibold text-slate-800">Usual Delivered Products</p>
                    ${renderProductChips(selectedUsualProducts, 6)}
                  </div>

                  <div class="rounded-xl border p-3.5 space-y-2.5">
                    <div class="flex items-center justify-between">
                      <p class="text-xs font-semibold text-slate-800">Recent Delivery History</p>
                      <span class="font-mono text-[11px] text-slate-500">${selectedDeliveryHist.length} shown</span>
                    </div>
                    ${
                      selectedDeliveryHist.length === 0
                        ? `<p class="text-xs text-slate-500">No deliveries logged yet.</p>`
                        : selectedDeliveryHist
                            .map(
                              (row) => `
                          <div class="flex items-start justify-between gap-2 border-t pt-2 text-xs">
                            <div class="min-w-0">
                              <p class="font-medium text-slate-900 truncate">${escapeHtml(row.productsDelivered)}</p>
                              <p class="text-slate-500">${formatDate(row.date)} · ${escapeHtml(row.clientOrFacility)}</p>
                            </div>
                            <div class="shrink-0 text-right">
                              ${renderStatusBadge(row.outcome)}
                            </div>
                          </div>
                        `
                            )
                            .join('')
                    }
                  </div>
                </div>
              </div>
            </div>`
          : ''
      }

      <!-- Post-Deal Vendor Ratings Section -->
      <div class="card card-p5 space-y-4">
        <div class="card-header">
          <div>
            <h2 class="section-title">Post-Deal Vendor Ratings</h2>
            <p class="section-subtitle">
              Submit a 5-star vendor rating once a Purchase Order is delivered or settled. Ratings sync directly to the Vendor&apos;s Performance Overview.
            </p>
          </div>
          <span class="status-badge badge-amber">
            ${icon('award', 'icon-sm')}
            <span>${dealRatings.length} Rated Deal${dealRatings.length === 1 ? '' : 's'}</span>
          </span>
        </div>

        ${
          completedDeals.length === 0
            ? `<div class="empty-box py-8 text-sm text-slate-500">
                No completed or delivered deals available to rate yet. Once a Purchase Order is delivered or payment is settled, you can rate the vendor here.
              </div>`
            : `<div class="space-y-3">
                ${completedDeals
                  .map((po) => {
                    const existing = dealRatings.find((r) => r.poId === po.id);
                    return `
                    <div class="flex flex-col sm-flex-row gap-4 rounded-xl border p-4">
                      <div class="space-y-1.5 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-mono text-xs font-semibold text-blue-600">${escapeHtml(po.id)}</span>
                          ${renderStatusBadge(po.status)}
                          ${
                            existing
                              ? `<span class="status-badge badge-emerald">
                                  ${icon('check-circle-2', 'icon-xs')}
                                  <span>Rated ${formatDate(existing.ratedDate)}</span>
                                </span>`
                              : ''
                          }
                        </div>
                        <p class="font-medium text-slate-900">
                          ${escapeHtml(po.title)} · <span class="text-slate-600">${escapeHtml(po.vendorName)}</span>
                        </p>
                        <p class="text-xs text-slate-500 tabular-nums">
                          Deal Value: <span class="font-mono font-semibold text-slate-800">${formatCurrency(po.totalAmount)}</span> · Target Date ${formatDate(po.expectedDeliveryDate)}
                        </p>
                        ${
                          existing
                            ? `<div class="pt-1 flex flex-wrap items-center gap-3">
                                ${renderStarDisplay(existing.overallRating, 'sm')}
                                ${
                                  existing.comment
                                    ? `<span class="inline-flex items-center gap-1 text-xs text-slate-600">
                                        ${icon('message-square-text', 'icon-sm')}
                                        <span>&ldquo;${escapeHtml(existing.comment)}&rdquo;</span>
                                      </span>`
                                    : ''
                                }
                              </div>`
                            : ''
                        }
                      </div>
                      <button
                        type="button"
                        data-rate-po="${escapeHtml(po.id)}"
                        class="btn btn-md ${existing ? 'btn-outline' : 'btn-gradient'} shrink-0"
                      >
                        ${icon('star', 'icon-sm')}
                        <span>${existing ? 'Update Deal Rating' : 'Rate Vendor After Deal'}</span>
                      </button>
                    </div>
                  `;
                  })
                  .join('')}
              </div>`
        }
      </div>

      ${renderDataTable({
        tableId: 'perf',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search vendor scorecard or products...',
        filterOptions: ['All', 'Active', 'Inactive', 'Under Review', 'Suspended'],
        activeFilter: status,
        columns: [
          {
            header: 'Rank',
            render: (v) => `<span class="font-mono text-xs font-bold text-slate-700 tabular-nums">#${rankMap.get(v.id) || '-'}</span>`,
          },
          {
            header: 'Vendor & Usual Products',
            render: (v) => `
              <div class="space-y-1.5">
                <div>
                  <p class="font-semibold text-slate-900">${escapeHtml(v.shortName || v.name)}</p>
                  <p class="text-xs text-slate-500">${escapeHtml(v.location || v.category)}</p>
                </div>
                ${renderProductChips(getVendorUsualProducts(v, purchaseOrders), 2)}
              </div>
            `,
          },
          {
            header: 'Delivery (40%)',
            align: 'right',
            render: (v) => `<span class="font-mono tabular-nums">${v.onTimeRate}</span>`,
          },
          {
            header: 'Quality (30%)',
            align: 'right',
            render: (v) => `<span class="font-mono tabular-nums">${v.qualityScore}</span>`,
          },
          {
            header: 'Fulfilment (20%)',
            align: 'right',
            render: (v) => `<span class="font-mono tabular-nums">${v.fulfilmentRate ?? 0}</span>`,
          },
          {
            header: 'Invoice Acc. (10%)',
            align: 'right',
            render: (v) => `<span class="font-mono tabular-nums">${v.invoiceAccuracy}</span>`,
          },
          {
            header: 'Previous Trend',
            render: (v) => {
              const trend = getPerformanceTrendInfo(v);
              const stats = vendorRatingStats.get(v.id);
              return `
                <div class="space-y-1">
                  <span class="font-mono text-xs font-medium ${trend.tone === 'emerald' ? 'text-emerald-700' : trend.tone === 'red' ? 'text-red-600' : 'text-slate-500'}">${escapeHtml(trend.label)}</span>
                  ${stats ? `<div>${renderStarDisplay(stats.avg, 'sm')}</div>` : ''}
                </div>
              `;
            },
          },
          {
            header: 'Overall Score',
            align: 'right',
            render: (v) => `<span class="font-mono font-bold text-blue-700 tabular-nums">${Number(v.overallScore || 0).toFixed(1)}%</span>`,
          },
          {
            header: 'Dossier',
            align: 'right',
            render: (v) => `
              <button type="button" data-vendor-dossier="${escapeHtml(v.id)}" class="btn btn-xs btn-outline">
                ${icon('history', 'icon-xs')}
                <span>History</span>
              </button>
            `,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindChartTooltips(root);
      bindDataTableControls(root, uiState.perf, rerender);
      root.querySelector('#perf-trend-vendor-select')?.addEventListener('change', (e) => {
        uiState.perfTrendVendorId = e.target.value;
        rerender();
      });
      root.querySelectorAll('[data-vendor-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openVendorDossierModal(btn.getAttribute('data-vendor-dossier'));
        });
      });
      root.querySelectorAll('[data-rate-po]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = purchaseOrders.find((p) => p.id === btn.getAttribute('data-rate-po'));
          if (po) openRatingModal(po);
        });
      });
    },
  };
}

/* 7. INVOICE MANAGEMENT & 3-WAY MATCH */
export function renderInvoiceManagementPage({ rerender }) {
  const { invoices } = store.snapshot;
  const { search, status } = uiState.invoices;
  const q = search.trim().toLowerCase();

  const filtered = invoices.filter((inv) => {
    const matchesStatus = status === 'All' || inv.status === status;
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.poId.toLowerCase().includes(q) ||
      inv.vendorName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openInvoiceReviewModal = (inv) => {
    openModal({
      title: `Invoice Review · ${inv.invoiceNumber}`,
      subtitle: `${inv.vendorName} · Submitted ${formatDate(inv.submittedDate)}`,
      size: 'xl',
      bodyHtml: `
        <div class="space-y-5">
          ${renderThreeWayMatchCard(inv)}
          ${
            inv.notes
              ? `<div class="rounded-lg border bg-white p-3.5 text-xs text-slate-700">
                  <span class="font-semibold text-slate-900">Notes: </span>${escapeHtml(inv.notes)}
                </div>`
              : ''
          }
          ${
            inv.rejectionReason
              ? `<div class="alert alert-red">
                  <span><span class="font-semibold">Rejection Reason: </span>${escapeHtml(inv.rejectionReason)}</span>
                </div>`
              : ''
          }
          ${
            ['Pending', 'Submitted', 'Under Review', 'Overdue'].includes(inv.status)
              ? `<div id="inv-action-bar" class="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
                  <button type="button" id="inv-reject-start-btn" class="btn btn-md btn-danger-soft">
                    ${icon('x-circle', 'icon-md')}
                    <span>Reject Invoice</span>
                  </button>
                  <button type="button" id="inv-approve-btn" class="btn btn-md btn-emerald">
                    ${icon('check-circle-2', 'icon-md')}
                    <span>Approve for Payment</span>
                  </button>
                </div>
                <form id="inv-reject-form" class="space-y-3 border-t pt-4 hidden">
                  <label class="field-label">Rejection Reason (sent to Vendor Portal)</label>
                  <textarea id="inv-reject-reason" rows="3" required placeholder="Explain quantity or price discrepancy against PO / GRN..." class="textarea"></textarea>
                  <div class="flex justify-end gap-3">
                    <button type="button" id="inv-reject-back" class="btn btn-md btn-outline">Back</button>
                    <button type="submit" class="btn btn-md btn-danger">Confirm Rejection</button>
                  </div>
                </form>`
              : ''
          }
        </div>
      `,
      onMount: (slot) => {
        slot.querySelector('#inv-approve-btn')?.addEventListener('click', () => {
          store.reviewInvoice(inv.id, 'Approved');
          closeModal();
          rerender();
        });
        slot.querySelector('#inv-reject-start-btn')?.addEventListener('click', () => {
          slot.querySelector('#inv-action-bar').classList.add('hidden');
          slot.querySelector('#inv-reject-form').classList.remove('hidden');
        });
        slot.querySelector('#inv-reject-back')?.addEventListener('click', () => {
          slot.querySelector('#inv-reject-form').classList.add('hidden');
          slot.querySelector('#inv-action-bar').classList.remove('hidden');
        });
        slot.querySelector('#inv-reject-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const reason = slot.querySelector('#inv-reject-reason').value.trim();
          if (!reason) return;
          store.reviewInvoice(inv.id, 'Rejected', reason);
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      ${renderDataTable({
        tableId: 'invoices',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search invoice ID, PO ID, or vendor...',
        filterOptions: ['All', 'Pending', 'Under Review', 'Overdue', 'Approved', 'Rejected', 'Paid'],
        activeFilter: status,
        columns: [
          {
            header: 'Invoice ID',
            render: (inv) => `
              <div>
                <p class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(inv.invoiceNumber)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(inv.grnId || 'No GRN')}</p>
              </div>
            `,
          },
          {
            header: 'Vendor',
            render: (inv) => `<span class="font-medium text-slate-900">${escapeHtml(inv.vendorName)}</span>`,
          },
          {
            header: 'PO ID',
            render: (inv) => `<span class="font-mono text-xs font-semibold text-slate-700 tabular-nums">${escapeHtml(inv.poId)}</span>`,
          },
          {
            header: 'Invoice Amount',
            align: 'right',
            render: (inv) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrencyExact(inv.billedAmount)}</span>`,
          },
          {
            header: 'Invoice Date',
            render: (inv) => `<span class="tabular-nums text-slate-800">${formatDate(inv.submittedDate)}</span>`,
          },
          {
            header: '3-Way Match',
            render: (inv) => renderStatusBadge(inv.matchStatus),
          },
          {
            header: 'Status',
            render: (inv) => renderStatusBadge(inv.status),
          },
          {
            header: 'Inspect',
            align: 'right',
            render: (inv) => `
              <button type="button" data-review-inv="${escapeHtml(inv.id)}" class="btn btn-sm btn-outline font-semibold">
                ${icon('file-search', 'icon-sm')}
                <span>3-Way Match</span>
              </button>
            `,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.invoices, rerender);
      root.querySelectorAll('[data-review-inv]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inv = invoices.find((i) => i.id === btn.getAttribute('data-review-inv'));
          if (inv) openInvoiceReviewModal(inv);
        });
      });
    },
  };
}

/* 8. PAYMENT MANAGEMENT */
export function renderPaymentManagementPage({ rerender }) {
  const { payments, invoices } = store.snapshot;
  const { search, status } = uiState.payments;
  const q = search.trim().toLowerCase();

  const invoiceMap = new Map(invoices.map((inv) => [inv.id, inv]));
  const totalPending = payments
    .filter((p) => p.status === 'Pending' || p.status === 'Scheduled')
    .reduce((s, p) => s + (p.amount > 0 ? p.amount : invoiceMap.get(p.invoiceId)?.billedAmount || 0), 0);
  const totalOverdue = payments
    .filter((p) => p.status === 'Overdue')
    .reduce((s, p) => s + (p.amount > 0 ? p.amount : invoiceMap.get(p.invoiceId)?.billedAmount || 0), 0);
  const totalSettled = payments.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);

  const filtered = payments.filter((p) => {
    const matchesStatus = status === 'All' || p.status === status;
    const matchesSearch =
      !q ||
      p.id.toLowerCase().includes(q) ||
      p.invoiceNumber.toLowerCase().includes(q) ||
      p.vendorName.toLowerCase().includes(q) ||
      p.referenceCode.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openSettleModal = (payment) => {
    const defaultRef = `UTR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
    const releaseAmount =
      payment.amount > 0 ? payment.amount : invoiceMap.get(payment.invoiceId)?.billedAmount || 0;
    openModal({
      title: `Release Payment · ${payment.id}`,
      subtitle: `${payment.vendorName} · ${payment.invoiceNumber} · ${formatCurrencyExact(releaseAmount)}`,
      size: 'md',
      bodyHtml: `
        <form id="settle-form" class="space-y-4">
          <div>
            <label class="field-label">Payment Method</label>
            <select name="method" class="select">
              <option value="NEFT / RTGS" ${payment.method === 'NEFT / RTGS' ? 'selected' : ''}>NEFT / RTGS</option>
              <option value="RTGS Wire" ${payment.method === 'RTGS Wire' ? 'selected' : ''}>RTGS Wire</option>
              <option value="IMPS Corporate" ${payment.method === 'IMPS Corporate' ? 'selected' : ''}>IMPS Corporate</option>
            </select>
          </div>
          <div>
            <label class="field-label">UTR / Treasury Reference Code</label>
            <input name="referenceCode" type="text" required value="${escapeHtml(defaultRef)}" class="input font-mono" />
          </div>
          <div class="modal-footer">
            <button type="button" id="settle-cancel-btn" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-emerald">Confirm Settlement</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#settle-cancel-btn')?.addEventListener('click', closeModal);
        slot.querySelector('#settle-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.markPaymentPaid(
            payment.id,
            String(fd.get('method') || 'NEFT / RTGS'),
            String(fd.get('referenceCode') || defaultRef)
          );
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm-grid-3 gap-4">
        ${renderStatCard({
          title: 'Pending Disbursements',
          value: formatCurrency(totalPending),
          subtitle: 'Invoices awaiting release',
          iconName: 'clock',
          accent: 'blue',
        })}
        ${renderStatCard({
          title: 'Overdue Balance',
          value: formatCurrency(totalOverdue),
          subtitle: 'Requires immediate treasury action',
          iconName: 'credit-card',
          accent: 'red',
        })}
        ${renderStatCard({
          title: 'Settled This Cycle',
          value: formatCurrency(totalSettled),
          subtitle: 'Completed vendor payouts',
          iconName: 'dollar-sign',
          accent: 'emerald',
        })}
      </div>

      ${renderDataTable({
        tableId: 'payments',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search payment ID, invoice ID, or vendor...',
        filterOptions: ['All', 'Pending', 'Overdue', 'Rejected', 'Paid'],
        activeFilter: status,
        columns: [
          {
            header: 'Payment ID',
            render: (p) => `<span class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${escapeHtml(p.id)}</span>`,
          },
          {
            header: 'Invoice ID',
            render: (p) => `<span class="font-mono text-xs font-semibold text-slate-700 tabular-nums">${escapeHtml(p.invoiceNumber)}</span>`,
          },
          {
            header: 'Vendor',
            render: (p) => `
              <div>
                <p class="font-medium text-slate-900">${escapeHtml(p.vendorName)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(p.method)} · <span class="font-mono">${escapeHtml(p.referenceCode)}</span></p>
              </div>
            `,
          },
          {
            header: 'Amount',
            align: 'right',
            render: (p) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrencyExact(p.amount)}</span>`,
          },
          {
            header: 'Payment Date',
            render: (p) => `<span class="tabular-nums ${p.paidDate ? 'text-emerald-700 font-medium' : 'text-slate-400'}">${p.paidDate ? formatDate(p.paidDate) : '—'}</span>`,
          },
          {
            header: 'Status',
            render: (p) => renderStatusBadge(p.status),
          },
          {
            header: 'Settlement',
            align: 'right',
            render: (p) =>
              p.status === 'Paid'
                ? `<span class="text-xs font-medium text-slate-400">Settled</span>`
                : p.status === 'Rejected'
                  ? `<span class="text-xs font-medium text-red-600">Blocked</span>`
                  : `<button type="button" data-pay-id="${escapeHtml(p.id)}" class="btn btn-sm btn-primary">
                      ${icon('check-circle-2', 'icon-sm')}
                      <span>Release Payment</span>
                    </button>`,
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindDataTableControls(root, uiState.payments, rerender);
      root.querySelectorAll('[data-pay-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = payments.find((item) => item.id === btn.getAttribute('data-pay-id'));
          if (p) openSettleModal(p);
        });
      });
    },
  };
}

/* 9. REPORTS & ANALYTICS */
const PIE_COLORS = ['#2563EB', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#14B8A6', '#F97316'];

export function renderReportsAnalyticsPage() {
  const { vendors, invoices, purchaseOrders } = store.snapshot;

  const poSpendSeries = [...purchaseOrders]
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
    .map((po) => ({
      month: po.id,
      spend: po.totalAmount,
    }));

  const categorySpend = purchaseOrders.reduce((acc, po) => {
    const key = po.category || 'Procurement';
    acc[key] = (acc[key] || 0) + po.totalAmount;
    return acc;
  }, {});
  const pieData = Object.entries(categorySpend).map(([name, value]) => ({ name, value }));

  const matchedCount = invoices.filter((i) => i.matchStatus === 'Matched').length;
  const matchRate = invoices.length ? Math.round((matchedCount / invoices.length) * 100) : 100;
  const avgScore = vendors.length
    ? (vendors.reduce((s, v) => s + Number(v.overallScore || 0), 0) / vendors.length).toFixed(1)
    : '0.0';
  const totalCommitted = purchaseOrders.reduce((s, po) => s + po.totalAmount, 0);

  const html = `
    <div class="space-y-6">
      <div class="card card-p5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="section-title">Executive Procurement &amp; AP Analytics</h2>
          <p class="section-subtitle">
            Spend concentration, purchase order volume (INR), and automated 3-way match compliance
          </p>
        </div>
        <button type="button" id="export-csv-btn" class="btn btn-md btn-primary">
          ${icon('download', 'icon-md')}
          <span>Export CSV Report</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm-grid-3 gap-4">
        <div class="card card-p5">
          <p class="text-xs font-medium text-slate-500">Active PO Committed Spend</p>
          <p class="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">${formatCurrency(totalCommitted)}</p>
          <p class="mt-1 text-xs text-slate-500">Across ${purchaseOrders.length} tracked orders</p>
        </div>
        <div class="card card-p5">
          <p class="text-xs font-medium text-slate-500">3-Way Match Compliance</p>
          <p class="mt-2 font-display text-2xl font-bold text-blue-600 tabular-nums">${matchRate}%</p>
          <p class="mt-1 text-xs text-slate-500">${matchedCount} of ${invoices.length} invoices matched cleanly</p>
        </div>
        <div class="card card-p5">
          <p class="text-xs font-medium text-slate-500">Portfolio Vendor Score</p>
          <p class="mt-2 font-display text-2xl font-bold text-purple-600 tabular-nums">${avgScore}%</p>
          <p class="mt-1 text-xs text-slate-500">Weighted composite across ${vendors.length} vendors</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg-grid-12 gap-6">
        <div class="card card-p5 lg-col-span-7">
          <h3 class="section-title">Purchase Order Spend Volume (INR)</h3>
          <p class="section-subtitle mb-4">Order-by-order committed value across ${purchaseOrders.length} purchase order${purchaseOrders.length === 1 ? '' : 's'}</p>
          <div class="h-72 w-full">
            ${
              poSpendSeries.length === 0
                ? `<div class="empty-box h-full">
                    <p class="text-sm font-medium text-slate-700">No purchase order spend history yet</p>
                    <p class="mt-1 text-xs text-slate-500">
                      Procurement spend volume will populate as purchase orders and invoices are processed.
                    </p>
                  </div>`
                : renderBarChartSvg({
                    data: poSpendSeries,
                    labelKey: 'month',
                    series: [{ key: 'spend', name: 'PO Spend (INR)', color: '#2563EB', darkColor: '#60A5FA' }],
                    domainMax: 'auto',
                    valueFormatter: (v) => formatCurrency(v),
                  })
            }
          </div>
        </div>

        <div class="card card-p5 lg-col-span-5">
          <h3 class="section-title">Spend by Procurement Category</h3>
          <p class="section-subtitle mb-4">Committed order allocation (INR)</p>
          ${
            pieData.length === 0
              ? `<div class="empty-box h-56">
                  <p class="text-sm font-medium text-slate-700">No category spend data yet</p>
                  <p class="mt-1 text-xs text-slate-500">
                    Purchase orders visualize spend distribution by procurement category.
                  </p>
                </div>`
              : `<div class="h-56 w-full flex items-center justify-center">
                  ${renderDonutChartSvg({
                    data: pieData,
                    colors: PIE_COLORS,
                    valueFormatter: (v) => formatCurrency(v),
                  })}
                </div>
                <div class="mt-2 grid grid-cols-2 gap-2 text-xs">
                  ${pieData
                    .map(
                      (entry, idx) => `
                    <div class="flex items-center gap-2 truncate">
                      <span style="width:0.625rem;height:0.625rem;flex-shrink:0;border-radius:0.125rem;background-color:${PIE_COLORS[idx % PIE_COLORS.length]};"></span>
                      <span class="truncate text-slate-600">${escapeHtml(entry.name)}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindChartTooltips(root);
      root.querySelector('#export-csv-btn')?.addEventListener('click', () => {
        downloadCsv(
          'vendor-performance-report.csv',
          [
            'Vendor ID',
            'Vendor Name',
            'Contact Person',
            'Location',
            'Rating %',
            'Delivery (40%)',
            'Quality (30%)',
            'Fulfilment (20%)',
            'Invoice Accuracy (10%)',
            'Overall Score %',
            'Status',
          ],
          vendors.map((v) => [
            v.id,
            v.name,
            v.contactName,
            v.location || '',
            v.rating ?? Math.round(v.overallScore),
            v.onTimeRate,
            v.qualityScore,
            v.fulfilmentRate ?? 0,
            v.invoiceAccuracy,
            Number(v.overallScore || 0).toFixed(1),
            v.status,
          ])
        );
        store.addToast({
          type: 'success',
          title: 'Analytics report exported',
          description: 'Downloaded vendor-performance-report.csv',
        });
      });
    },
  };
}
