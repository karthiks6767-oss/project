import { bindChartTooltips, renderBarChartSvg, renderLineChartSvg } from '../charts.js';
import {
  closeModal,
  openModal,
  renderDataTable,
  renderStarDisplay,
  renderStatCard,
  renderStatusBadge,
  renderThreeWayMatchCard,
} from '../components.js';
import { CATEGORY_DEFAULT_PRODUCTS, VENDOR_PORTAL_MONTHLY_SERIES } from '../data.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import {
  escapeHtml,
  formatCurrency,
  formatCurrencyExact,
  formatDate,
} from '../utils.js';

const vendorUiState = {
  pos: { search: '', status: 'All' },
  invoices: { search: '', status: 'All' },
  payments: { search: '', status: 'All' },
  comparison: {
    categoryFilter: 'All',
    searchQuery: '',
    vendorAId: '',
    vendorBId: '',
    activeBackgroundId: '',
  },
  invoiceSubmit: {
    lastVendorId: '',
    lastPoId: '',
    poId: '',
    invoiceNumber: `INV-2026-${Math.floor(508 + Math.random() * 90)}`,
    billedAmount: null,
    taxAmount: 0,
    dueDate: '2027-01-10',
    notes: '',
  },
};

function bindVendorTableControls(root, stateBucket, rerender) {
  root.querySelector('[data-table-search]')?.addEventListener('input', (e) => {
    stateBucket.search = e.target.value;
    rerender();
  });
  root.querySelectorAll('[data-table-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stateBucket.status = btn.getAttribute('data-filter-value') || 'All';
      rerender();
    });
  });
}

/* 1. VENDOR OVERVIEW */
export function renderVendorOverviewPage() {
  const { user, snapshot } = store;
  const { vendors, purchaseOrders, deliveries, invoices, payments, dealRatings } = snapshot;

  const vendorId = user?.vendorId || 'V001';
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

  const newOrders = myPOs.filter((po) => ['Pending', 'Pending Response'].includes(po.status)).length;
  const ordersAwaitingResponse = newOrders;
  const ordersInProgress = myPOs.filter((po) =>
    ['Accepted', 'Processing', 'In Transit', 'Delayed'].includes(po.status)
  ).length;
  const deliveriesInTransit = myDeliveries.filter((d) =>
    ['In Transit', 'Picked Up', 'Out for Delivery'].includes(d.status)
  ).length;
  const invoicesUnderReview = myInvoices.filter((i) =>
    ['Pending', 'Submitted', 'Under Review', 'Overdue'].includes(i.status)
  ).length;
  const rejectedInvoices = myInvoices.filter((i) => i.status === 'Rejected').length;
  const myInvMap = new Map(myInvoices.map((inv) => [inv.id, inv]));
  const pendingPayments = myPayments
    .filter((p) => !['Paid', 'Rejected'].includes(p.status))
    .reduce((s, p) => s + (p.amount > 0 ? p.amount : myInvMap.get(p.invoiceId)?.billedAmount || 0), 0);
  const performanceScore = Number(myVendor?.overallScore ?? 0).toFixed(1);

  const html = `
    <div class="space-y-6">
      <section class="overview-hero">
        <div class="min-w-0">
          <h2 class="overview-hero-title">${escapeHtml(myVendor?.name || user?.organization || 'Vendor Partner Workspace')}</h2>
          <div class="overview-hero-meta">
            <span class="font-mono">${escapeHtml(vendorId)}</span>
            <span aria-hidden="true">&middot;</span>
            <span>${escapeHtml(myVendor?.location || 'India')}</span>
            <span aria-hidden="true">&middot;</span>
            <span>${escapeHtml(myVendor?.paymentTerms || 'Net 30')}</span>
            <span aria-hidden="true">&middot;</span>
            <span class="tabular-nums">${performanceScore}% Composite Score</span>
          </div>
        </div>
        <button type="button" data-nav="/vendor/order-response" class="btn btn-md btn-gradient">
          ${icon('shopping-bag', 'icon-sm')}
          <span>Review Assigned Orders</span>
        </button>
      </section>

      <!-- All 8 Required Vendor Overview KPIs -->
      <div class="grid grid-cols-1 sm-grid-2 xl-grid-4 gap-4">
        ${renderStatCard({
          title: 'New Purchase Orders',
          value: newOrders,
          subtitle: 'Newly assigned by Buyer',
          iconName: 'shopping-bag',
          accent: 'blue',
          navTo: '/vendor/purchase-orders',
        })}
        ${renderStatCard({
          title: 'Orders Awaiting Response',
          value: ordersAwaitingResponse,
          subtitle: 'Requires Accept / Reject action',
          iconName: 'clock',
          accent: 'amber',
          navTo: '/vendor/order-response',
        })}
        ${renderStatCard({
          title: 'Orders In Progress',
          value: ordersInProgress,
          subtitle: 'Processing or active fulfillment',
          iconName: 'package-check',
          accent: 'purple',
          navTo: '/vendor/purchase-orders',
        })}
        ${renderStatCard({
          title: 'Deliveries In Transit',
          value: deliveriesInTransit,
          subtitle: 'Active carrier shipments',
          iconName: 'truck',
          accent: 'blue',
          navTo: '/vendor/deliveries',
        })}
        ${renderStatCard({
          title: 'Invoices Under Review',
          value: invoicesUnderReview,
          subtitle: 'In Buyer 3-way match queue',
          iconName: 'file-warning',
          accent: 'amber',
          navTo: '/vendor/invoices',
        })}
        ${renderStatCard({
          title: 'Rejected Invoices',
          value: rejectedInvoices,
          subtitle: 'Action required for resubmission',
          iconName: 'x-circle',
          accent: 'red',
          navTo: '/vendor/invoices',
        })}
        ${renderStatCard({
          title: 'Pending Payments',
          value: formatCurrency(pendingPayments),
          subtitle: 'Scheduled or awaiting release',
          iconName: 'credit-card',
          accent: 'purple',
          navTo: '/vendor/payments',
        })}
        ${renderStatCard({
          title: 'Current Performance Score',
          value: `${performanceScore}%`,
          subtitle:
            myRatings.length > 0
              ? `★ ${avgStarRating.toFixed(1)}/5 · Rating ${myVendor?.rating ?? Math.round(myVendor?.overallScore || 0)}%`
              : myVendor
                ? `${myVendor.onTimeRate}% Delivery · ${myVendor.qualityScore}% QA`
                : 'No performance records yet',
          iconName: 'award',
          accent: 'emerald',
          navTo: '/vendor/performance',
        })}
      </div>

      <!-- Vendor Performance Chart & Action Queue -->
      <div class="grid grid-cols-1 lg-grid-12 gap-6">
        <div class="card card-p5 lg-col-span-7">
          <div class="card-header">
            <div>
              <h2 class="section-title">My SLA Score Breakdown</h2>
              <p class="section-subtitle">Weighted performance pillars across Delivery, Quality, Fulfilment &amp; Billing</p>
            </div>
            <button type="button" data-nav="/vendor/performance" class="btn-link-purple">View Breakdown</button>
          </div>
          ${
            VENDOR_PORTAL_MONTHLY_SERIES.length > 0
              ? `<div class="mt-4 h-72 w-full">
                  ${renderLineChartSvg({
                    data: VENDOR_PORTAL_MONTHLY_SERIES,
                    labelKey: 'month',
                    series: [
                      { key: 'onTimeRate', name: 'On-Time Rate %', color: '#7C3AED', darkColor: '#A78BFA' },
                      { key: 'invoiceAccuracy', name: 'Invoice Accuracy %', color: '#2563EB', darkColor: '#60A5FA' },
                    ],
                    domainMin: 80,
                    domainMax: 100,
                  })}
                </div>`
              : myVendor
                ? `<div class="mt-4 h-72 w-full">
                    ${renderBarChartSvg({
                      data: [
                        { pillar: 'Delivery (40%)', score: myVendor.onTimeRate ?? 0 },
                        { pillar: 'Quality (30%)', score: myVendor.qualityScore ?? 0 },
                        { pillar: 'Fulfilment (20%)', score: myVendor.fulfilmentRate ?? 0 },
                        { pillar: 'Invoice Acc. (10%)', score: myVendor.invoiceAccuracy ?? 0 },
                        { pillar: 'Overall Score', score: Number(myVendor.overallScore ?? 0) },
                      ],
                      labelKey: 'pillar',
                      series: [{ key: 'score', name: 'SLA Score (%)', color: '#7C3AED', darkColor: '#A78BFA' }],
                      domainMax: 100,
                      valueFormatter: (v) => `${v}%`,
                      showLegend: false,
                    })}
                  </div>`
                : `<div class="mt-4 empty-box h-72 text-sm text-slate-500">
                    No monthly SLA history recorded yet. Performance metrics populate as purchase orders and deliveries complete.
                  </div>`
          }
        </div>

        <div class="card card-p5 lg-col-span-5">
          <div class="card-header">
            <div>
              <h2 class="section-title">Recent Orders &amp; Invoices</h2>
              <p class="section-subtitle">Items needing supplier attention</p>
            </div>
            <button type="button" data-nav="/vendor/order-response" class="btn-link-blue">Respond Now</button>
          </div>

          <div class="mt-4 space-y-3">
            ${
              myPOs.length === 0
                ? `<div class="empty-box h-60 text-sm text-slate-500">
                    No purchase orders assigned yet. Orders issued by the Buyer will appear here.
                  </div>`
                : myPOs
                    .slice(0, 4)
                    .map(
                      (po) => `
                  <div class="flex items-center justify-between gap-3 rounded-lg border p-3.5">
                    <div class="min-w-0">
                      <p class="font-mono text-xs font-semibold text-slate-900">${escapeHtml(po.id)}</p>
                      <p class="text-sm font-medium text-slate-800 truncate">${escapeHtml(po.title)}</p>
                      <p class="text-xs text-slate-500">
                        Due ${formatDate(po.expectedDeliveryDate)} ·
                        <span class="font-mono font-medium text-slate-700">${formatCurrency(po.totalAmount)}</span>
                      </p>
                    </div>
                    ${renderStatusBadge(po.status)}
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    </div>
  `;

  return { html, bind: (root) => bindChartTooltips(root) };
}

/* 2. MY PROFILE */
export function renderVendorProfilePage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const vendor = snapshot.vendors.find((v) => v.id === vendorId);

  const html = `
    <div class="grid grid-cols-1 lg-grid-12 gap-6">
      <div class="card card-p6 lg-col-span-5 space-y-5">
        <div class="flex items-start justify-between gap-3 border-b pb-4">
          <div>
            <p class="font-mono text-xs font-semibold text-purple-600">${escapeHtml(vendorId)}</p>
            <h2 class="mt-1 font-display text-xl font-bold text-slate-900">
              ${escapeHtml(vendor?.name || user?.organization || 'Unregistered Vendor Profile')}
            </h2>
            <p class="text-sm text-slate-500">
              ${escapeHtml(vendor?.category || 'Complete your supplier profile on the right to register')}
            </p>
          </div>
          ${renderStatusBadge(vendor?.status || 'Under Review')}
        </div>

        ${
          !vendor
            ? `<div class="empty-box text-left text-xs text-slate-600 space-y-2" style="align-items:flex-start;">
                <div class="flex items-center gap-2 font-semibold text-slate-800">
                  ${icon('building-2', 'icon-md')}
                  <span>No directory record found yet</span>
                </div>
                <p>Save your contact and company details on the right to publish your vendor profile automatically into the Buyer&apos;s Vendor Management portal.</p>
              </div>`
            : ''
        }

        <dl class="space-y-3 text-sm">
          <div class="dl-row">
            <dt class="text-slate-500">Location</dt>
            <dd class="font-medium text-slate-900">${escapeHtml(vendor?.location || 'Not entered')}</dd>
          </div>
          <div class="dl-row">
            <dt class="text-slate-500">GSTIN / Tax ID</dt>
            <dd class="font-mono font-medium text-slate-900">${escapeHtml(vendor?.taxId || 'Not entered')}</dd>
          </div>
          <div class="dl-row">
            <dt class="text-slate-500">Contracted Terms</dt>
            <dd class="font-mono font-medium text-slate-900">${escapeHtml(vendor?.paymentTerms || 'Net 30')}</dd>
          </div>
          <div class="dl-row">
            <dt class="text-slate-500">Remittance Account</dt>
            <dd class="font-mono font-medium text-slate-900">${escapeHtml(vendor?.bankAccountMasked || 'Pending Setup')}</dd>
          </div>
          <div class="dl-row">
            <dt class="text-slate-500">Partner Since</dt>
            <dd class="text-slate-900 tabular-nums">${vendor?.joinedDate ? formatDate(vendor.joinedDate) : 'Pending registration'}</dd>
          </div>
        </dl>

        <div class="border-t pt-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Products Usually Delivered</p>
          <div class="product-chip-list">
            ${(
              vendor?.usualProducts && vendor.usualProducts.length > 0
                ? vendor.usualProducts
                : CATEGORY_DEFAULT_PRODUCTS[vendor?.category || 'Industrial & Logistics'] || ['General Procurement Supplies']
            )
              .map((prod) => `<span class="product-chip">${escapeHtml(prod)}</span>`)
              .join('')}
          </div>
        </div>
      </div>

      <form id="vendor-profile-form" class="card card-p6 lg-col-span-7 space-y-4">
        <div class="border-b pb-4">
          <h3 class="section-title">Contact &amp; Remittance Details</h3>
          <p class="section-subtitle">Updates sync automatically with the Buyer&apos;s Vendor Management portal.</p>
        </div>

        <div class="grid grid-cols-1 sm-grid-2 gap-4">
          <div>
            <label class="field-label">Company Name</label>
            <input name="name" type="text" required value="${escapeHtml(vendor?.name || user?.organization || '')}" placeholder="Enter legal company name" class="input" />
          </div>
          <div>
            <label class="field-label">Supply Category</label>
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
                .map((c) => `<option ${(vendor?.category || 'Industrial & Logistics') === c ? 'selected' : ''}>${escapeHtml(c)}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Primary Contact Name</label>
            <input name="contactName" type="text" required value="${escapeHtml(vendor?.contactName || user?.name || '')}" placeholder="Full name" class="input" />
          </div>
          <div>
            <label class="field-label">Location (City)</label>
            <input name="location" type="text" required value="${escapeHtml(vendor?.location || '')}" placeholder="e.g., Bengaluru" class="input" />
          </div>
          <div>
            <label class="field-label">Billing &amp; PO Email</label>
            <input name="email" type="email" required value="${escapeHtml(vendor?.email || user?.email || '')}" placeholder="billing@company.in" class="input" />
          </div>
          <div>
            <label class="field-label">Phone Number</label>
            <input name="phone" type="text" required value="${escapeHtml(vendor?.phone || '')}" placeholder="+91 80 0000 0000" class="input" />
          </div>
          <div>
            <label class="field-label">GSTIN / Tax ID</label>
            <input name="taxId" type="text" required value="${escapeHtml(vendor?.taxId || '')}" placeholder="29AABCA1234F1Z5" class="input font-mono" />
          </div>
          <div>
            <label class="field-label">Payment Terms</label>
            <select name="paymentTerms" class="select">
              ${['Net 15', 'Net 30', 'Net 45', 'Net 60']
                .map((t) => `<option value="${t}" ${(vendor?.paymentTerms || 'Net 30') === t ? 'selected' : ''}>${t}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Remittance Account</label>
            <input name="bankAccountMasked" type="text" value="${escapeHtml(vendor?.bankAccountMasked || '')}" placeholder="•••• 4821 (HDFC Corporate)" class="input font-mono" />
          </div>
          <div>
            <label class="field-label">Dispatch Address</label>
            <input name="address" type="text" required value="${escapeHtml(vendor?.address || '')}" placeholder="Street, Industrial Area, City, PIN" class="input" />
          </div>
          <div class="sm-col-span-2">
            <label class="field-label">Usual Products Delivered (comma-separated)</label>
            <input name="usualProducts" type="text" value="${escapeHtml((vendor?.usualProducts || CATEGORY_DEFAULT_PRODUCTS[vendor?.category || 'Industrial & Logistics'] || []).join(', '))}" placeholder="e.g., CNC Machined Shafts, Industrial Bearings, Hydraulic Valves" class="input" />
          </div>
        </div>

        <div class="flex justify-end pt-4 border-t">
          <button type="submit" class="btn btn-md btn-primary">
            ${icon('save', 'icon-md')}
            <span>${vendor ? 'Save Profile Updates' : 'Register & Save Vendor Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      root.querySelector('#vendor-profile-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        store.updateVendor(vendorId, {
          name: String(fd.get('name') || '').trim() || user?.organization || 'Vendor Partner',
          category: String(fd.get('category') || 'Industrial & Logistics'),
          contactName: String(fd.get('contactName') || '').trim(),
          location: String(fd.get('location') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          taxId: String(fd.get('taxId') || '').trim() || 'Pending GSTIN',
          paymentTerms: String(fd.get('paymentTerms') || 'Net 30'),
          bankAccountMasked:
            String(fd.get('bankAccountMasked') || '').trim() || '•••• 0000 (Pending Setup)',
          address: String(fd.get('address') || '').trim(),
          usualProducts: String(fd.get('usualProducts') || '').trim(),
        });
        rerender();
      });
    },
  };
}

/* 3. VENDOR PURCHASE ORDERS */
export function renderVendorPurchaseOrdersPage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const { search, status } = vendorUiState.pos;
  const q = search.trim().toLowerCase();

  const filtered = snapshot.purchaseOrders
    .filter((po) => po.vendorId === vendorId)
    .filter((po) => {
      const matchesStatus = status === 'All' || po.status === status;
      const matchesSearch = !q || po.id.toLowerCase().includes(q) || po.title.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

  const openItemsModal = (po) => {
    openModal({
      title: `${po.id} · ${po.title}`,
      subtitle: `Expected by ${formatDate(po.expectedDeliveryDate)}`,
      bodyHtml: `
        <div class="space-y-4">
          <div class="table-scroll rounded-lg border">
            <table class="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Item</th>
                  <th class="text-right">Qty</th>
                  <th class="text-right">Unit Price</th>
                  <th class="text-right">Line Total</th>
                </tr>
              </thead>
              <tbody>
                ${po.items
                  .map(
                    (it) => `
                  <tr>
                    <td class="font-mono text-xs">${escapeHtml(it.sku)}</td>
                    <td>${escapeHtml(it.description)}</td>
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
            po.notes
              ? `<div class="rounded-lg border bg-slate-50 p-3 text-xs text-slate-700">
                  <span class="font-semibold text-slate-900">Buyer Instructions: </span>${escapeHtml(po.notes)}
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
        tableId: 'vendor-pos',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search PO number or description...',
        filterOptions: ['All', 'Pending', 'Processing', 'In Transit', 'Delayed', 'Delivered', 'Closed'],
        activeFilter: status,
        columns: [
          {
            header: 'PO Number',
            render: (po) => `<span class="font-mono text-xs font-semibold text-slate-900">${escapeHtml(po.id)}</span>`,
          },
          {
            header: 'Order Description',
            render: (po) => `
              <div>
                <p class="font-medium text-slate-900">${escapeHtml(po.title)}</p>
                <p class="text-xs text-slate-500">Issued ${formatDate(po.issueDate)}</p>
              </div>
            `,
          },
          {
            header: 'Requested Delivery',
            render: (po) => `<span class="tabular-nums">${formatDate(po.expectedDeliveryDate)}</span>`,
          },
          {
            header: 'Order Value',
            align: 'right',
            render: (po) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrency(po.totalAmount)}</span>`,
          },
          {
            header: 'Status',
            render: (po) => renderStatusBadge(po.status),
          },
          {
            header: 'Items',
            align: 'right',
            render: (po) => `
              <button type="button" data-vendor-po-id="${escapeHtml(po.id)}" class="btn btn-sm btn-outline">
                ${icon('eye', 'icon-sm')}
                <span>Line Items</span>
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
      bindVendorTableControls(root, vendorUiState.pos, rerender);
      root.querySelectorAll('[data-vendor-po-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = snapshot.purchaseOrders.find((p) => p.id === btn.getAttribute('data-vendor-po-id'));
          if (po) openItemsModal(po);
        });
      });
    },
  };
}

/* 4. ORDER RESPONSE */
export function renderVendorOrderResponsePage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const myPOs = snapshot.purchaseOrders.filter((po) => po.vendorId === vendorId);
  const pendingPOs = myPOs.filter((po) => ['Pending', 'Pending Response'].includes(po.status));
  const respondedPOs = myPOs.filter((po) => !['Pending', 'Pending Response'].includes(po.status));

  const openResponseModal = (po, decision) => {
    const defaultNote =
      decision === 'Accepted' ? 'Confirmed capacity and delivery schedule per PO terms.' : '';
    openModal({
      title: `${decision === 'Accepted' ? 'Accept' : 'Reject'} Purchase Order · ${po.id}`,
      size: 'md',
      bodyHtml: `
        <form id="po-response-form" class="space-y-4">
          <div>
            <label class="field-label">${decision === 'Accepted' ? 'Fulfillment Confirmation Note' : 'Reason for Rejection'}</label>
            <textarea
              name="note"
              rows="3"
              required
              placeholder="${decision === 'Accepted' ? 'Confirm lead time or dock schedule...' : 'Specify capacity conflict, pricing mismatch, or lead-time constraint...'}"
              class="textarea"
            >${escapeHtml(defaultNote)}</textarea>
          </div>
          <div class="flex justify-end gap-3 pt-2">
            <button type="button" id="po-resp-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md ${decision === 'Accepted' ? 'btn-emerald' : 'btn-danger'}">Confirm ${decision}</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#po-resp-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#po-response-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.respondToPurchaseOrder(po.id, decision, String(fd.get('note') || ''));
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
            <h2 class="section-title">Purchase Orders Awaiting Response (${pendingPOs.length})</h2>
            <p class="section-subtitle">
              Accepting an order automatically initializes shipment tracking for the Buyer.
            </p>
          </div>
        </div>

        ${
          pendingPOs.length === 0
            ? `<p class="py-10 text-center text-sm text-slate-500">All assigned purchase orders have been responded to.</p>`
            : `<div class="mt-4 grid grid-cols-1 lg-grid-2 gap-4">
                ${pendingPOs
                  .map(
                    (po) => `
                  <div class="flex flex-col justify-between rounded-xl border p-5">
                    <div>
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-mono text-xs font-semibold text-blue-600">${escapeHtml(po.id)}</span>
                        ${renderStatusBadge(po.status)}
                      </div>
                      <h3 class="mt-2 font-display text-base font-semibold text-slate-900">${escapeHtml(po.title)}</h3>
                      <p class="mt-1 text-xs text-slate-500">
                        Issued ${formatDate(po.issueDate)} · Delivery requested by
                        <span class="font-medium text-slate-800">${formatDate(po.expectedDeliveryDate)}</span>
                      </p>
                      <p class="mt-3 font-mono text-lg font-bold text-slate-900 tabular-nums">${formatCurrency(po.totalAmount)}</p>
                      ${po.notes ? `<p class="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">${escapeHtml(po.notes)}</p>` : ''}
                    </div>
                    <div class="mt-5 flex items-center gap-3 pt-4 border-t">
                      <button type="button" data-accept-po="${escapeHtml(po.id)}" class="flex-1 btn btn-sm btn-emerald" style="padding-top:0.5rem;padding-bottom:0.5rem;">
                        ${icon('check-circle-2', 'icon-md')}
                        <span>Accept Order</span>
                      </button>
                      <button type="button" data-reject-po="${escapeHtml(po.id)}" class="flex-1 btn btn-sm btn-danger-soft" style="padding-top:0.5rem;padding-bottom:0.5rem;">
                        ${icon('x-circle', 'icon-md')}
                        <span>Reject Order</span>
                      </button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>

      <div class="card card-p5">
        <h3 class="section-title mb-4">Response History</h3>
        <div class="space-y-2.5">
          ${
            respondedPOs.length === 0
              ? `<p class="text-xs text-slate-500">No response history yet.</p>`
              : respondedPOs
                  .map(
                    (po) => `
                <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm">
                  <div>
                    <p class="font-medium text-slate-900">
                      <span class="font-mono text-xs text-slate-500 mr-2">${escapeHtml(po.id)}</span>
                      ${escapeHtml(po.title)}
                    </p>
                    ${po.vendorResponseNote ? `<p class="mt-0.5 text-xs text-slate-500">${escapeHtml(po.vendorResponseNote)}</p>` : ''}
                  </div>
                  ${renderStatusBadge(po.status)}
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      root.querySelectorAll('[data-accept-po]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = pendingPOs.find((p) => p.id === btn.getAttribute('data-accept-po'));
          if (po) openResponseModal(po, 'Accepted');
        });
      });
      root.querySelectorAll('[data-reject-po]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = pendingPOs.find((p) => p.id === btn.getAttribute('data-reject-po'));
          if (po) openResponseModal(po, 'Rejected');
        });
      });
    },
  };
}

/* 5. DELIVERY UPDATES */
export function renderVendorDeliveryUpdatesPage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const activePOs = snapshot.purchaseOrders.filter(
    (po) => po.vendorId === vendorId && ['Accepted', 'Processing', 'In Transit', 'Delayed', 'Delivered'].includes(po.status)
  );

  const openDeliveryModal = (po) => {
    const existing = snapshot.deliveries.find((d) => d.poId === po.id);
    const defaultTracking =
      existing?.trackingNumber || `TRK-${Math.floor(77000000 + Math.random() * 999999)}`;

    openModal({
      title: `Update Shipment · ${po.id}`,
      subtitle: po.title,
      bodyHtml: `
        <form id="delivery-update-form" class="space-y-4">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Delivery Status</label>
              <select name="status" class="select">
                ${['Scheduled', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed']
                  .map((s) => `<option value="${s}" ${(existing?.status || 'Picked Up') === s ? 'selected' : ''}>${s}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="field-label">Carrier Name</label>
              <input name="carrier" type="text" required value="${escapeHtml(existing?.carrier || 'BlueDart Surface Freight')}" class="input" />
            </div>
            <div>
              <label class="field-label">Tracking Number</label>
              <input name="trackingNumber" type="text" required value="${escapeHtml(defaultTracking)}" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Current Checkpoint</label>
              <input name="location" type="text" required value="Regional Transit Hub" class="input" />
            </div>
          </div>
          <div>
            <label class="field-label">Milestone Note</label>
            <textarea name="note" rows="2" required class="textarea">Shipment departed origin dock on schedule.</textarea>
          </div>
          <div class="modal-footer">
            <button type="button" id="del-update-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-primary">Publish Delivery Update</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#del-update-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#delivery-update-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.updateDeliveryStatus(
            po.id,
            String(fd.get('status') || 'In Transit'),
            String(fd.get('carrier') || ''),
            String(fd.get('trackingNumber') || ''),
            String(fd.get('location') || ''),
            String(fd.get('note') || '')
          );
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
            <h2 class="section-title">Active Fulfillment &amp; Shipment Dispatch</h2>
            <p class="section-subtitle">
              Update carrier tracking and transit milestones synced directly to Buyer Delivery Tracking.
            </p>
          </div>
        </div>

        <div class="mt-4 space-y-3">
          ${
            activePOs.length === 0
              ? `<div class="empty-box py-10 text-sm text-slate-500">
                  No accepted purchase orders awaiting shipment updates yet. Accept an incoming order in Order Response to initialize delivery tracking.
                </div>`
              : activePOs
                  .map((po) => {
                    const del = snapshot.deliveries.find((d) => d.poId === po.id);
                    return `
                    <div class="flex flex-col sm-flex-row gap-4 rounded-xl border p-4">
                      <div class="space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-mono text-xs font-semibold text-blue-600">${escapeHtml(po.id)}</span>
                          ${renderStatusBadge(del?.status || po.status)}
                        </div>
                        <p class="font-medium text-slate-900">${escapeHtml(po.title)}</p>
                        <p class="text-xs text-slate-500">
                          ${
                            del
                              ? `${escapeHtml(del.carrier)} · Tracking ${escapeHtml(del.trackingNumber)} · ETA ${formatDate(del.estimatedArrival)}`
                              : `Target Delivery: ${formatDate(po.expectedDeliveryDate)}`
                          }
                        </p>
                      </div>
                      <button type="button" data-update-del="${escapeHtml(po.id)}" class="btn btn-sm btn-primary shrink-0" style="padding:0.5rem 1rem;">
                        ${icon('truck', 'icon-md')}
                        <span>Update Delivery Status</span>
                      </button>
                    </div>
                  `;
                  })
                  .join('')
          }
        </div>
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      root.querySelectorAll('[data-update-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const po = activePOs.find((p) => p.id === btn.getAttribute('data-update-del'));
          if (po) openDeliveryModal(po);
        });
      });
    },
  };
}

/* 6. INVOICE SUBMISSION */
export function renderVendorInvoiceSubmissionPage({ navigate, rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const eligiblePOs = snapshot.purchaseOrders.filter(
    (po) => po.vendorId === vendorId && ['Accepted', 'Processing', 'In Transit', 'Delayed', 'Delivered', 'Closed'].includes(po.status)
  );

  if (vendorUiState.invoiceSubmit.lastVendorId !== vendorId) {
    vendorUiState.invoiceSubmit.lastVendorId = vendorId;
    vendorUiState.invoiceSubmit.poId = '';
    vendorUiState.invoiceSubmit.billedAmount = null;
  }

  const selectedPO = eligiblePOs.find((p) => p.id === vendorUiState.invoiceSubmit.poId) || eligiblePOs[0];
  if (selectedPO && (vendorUiState.invoiceSubmit.billedAmount === null || vendorUiState.invoiceSubmit.lastPoId !== selectedPO.id)) {
    vendorUiState.invoiceSubmit.lastPoId = selectedPO.id;
    vendorUiState.invoiceSubmit.poId = selectedPO.id;
    vendorUiState.invoiceSubmit.billedAmount = selectedPO.totalAmount;
  }
  const billedAmount = Number(vendorUiState.invoiceSubmit.billedAmount ?? selectedPO?.totalAmount ?? 0);
  const matchedGRN = snapshot.grns.find((g) => g.poId === selectedPO?.id);
  const poDelta = selectedPO ? billedAmount - selectedPO.totalAmount : 0;

  const html = `
    <div class="grid grid-cols-1 lg-grid-12 gap-6">
      <form id="vendor-inv-submit-form" class="card card-p6 lg-col-span-7 space-y-5">
        <div class="border-b pb-4">
          <h2 class="section-title">Submit PO-Backed Invoice</h2>
          <p class="section-subtitle">
            Invoices are automatically validated against the Buyer&apos;s PO and Goods Receipt (3-Way Match).
          </p>
        </div>

        ${
          eligiblePOs.length === 0
            ? `<div class="empty-box p-6 space-y-3">
                <p class="text-sm font-medium text-slate-800">No eligible purchase orders ready for invoicing</p>
                <p class="text-xs text-slate-500">
                  Once a Buyer issues a Purchase Order and you accept it in Order Response, it will appear here for invoice submission.
                </p>
                <button type="button" data-nav="/vendor/order-response" class="btn btn-sm btn-primary" style="padding:0.5rem 1rem;">
                  Go to Order Response
                </button>
              </div>`
            : `<div class="grid grid-cols-1 sm-grid-2 gap-4">
                <div class="sm-col-span-2">
                  <label class="field-label">Select Purchase Order</label>
                  <select id="inv-po-select" class="select">
                    ${eligiblePOs
                      .map(
                        (po) =>
                          `<option value="${escapeHtml(po.id)}" ${selectedPO?.id === po.id ? 'selected' : ''}>${escapeHtml(po.id)} — ${escapeHtml(po.title)} (${formatCurrencyExact(po.totalAmount)})</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div>
                  <label class="field-label">Vendor Invoice Number</label>
                  <input id="inv-number-input" type="text" required value="${escapeHtml(vendorUiState.invoiceSubmit.invoiceNumber)}" class="input font-mono" />
                </div>
                <div>
                  <label class="field-label">Payment Due Date</label>
                  <input id="inv-due-input" type="date" required value="${escapeHtml(vendorUiState.invoiceSubmit.dueDate)}" class="input" />
                </div>
                <div>
                  <label class="field-label">Billed Subtotal (INR)</label>
                  <input id="inv-billed-input" type="number" min="1" step="0.01" required value="${billedAmount}" class="input font-mono" />
                </div>
                <div>
                  <label class="field-label">Tax Amount (INR)</label>
                  <input id="inv-tax-input" type="number" min="0" step="0.01" value="${vendorUiState.invoiceSubmit.taxAmount}" class="input font-mono" />
                </div>
              </div>

              <div>
                <label class="field-label">Billing Notes / Remittance Reference</label>
                <textarea id="inv-notes-input" rows="3" placeholder="Optional surcharge approval code or delivery manifest reference..." class="textarea">${escapeHtml(vendorUiState.invoiceSubmit.notes)}</textarea>
              </div>

              <div class="flex justify-end pt-3 border-t">
                <button type="submit" class="btn btn-lg btn-gradient">
                  ${icon('file-plus-2', 'icon-md')}
                  <span>Submit Invoice to Buyer AP</span>
                </button>
              </div>`
        }
      </form>

      <div class="card card-p6 lg-col-span-5 space-y-4">
        <div class="border-b pb-4">
          <h3 class="section-title">Pre-Submission Match Preview</h3>
          <p class="section-subtitle">Compare your invoice amount against Buyer records before sending.</p>
        </div>

        ${
          !selectedPO
            ? `<div class="empty-box h-48 text-xs text-slate-500">
                Select an accepted Purchase Order to preview 3-way match validation against Buyer PO and Warehouse GRN records.
              </div>`
            : `<div class="space-y-3 text-sm">
                <div class="flex justify-between rounded-lg bg-slate-50 p-3">
                  <span class="text-slate-600">Contracted PO Total</span>
                  <span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrencyExact(selectedPO.totalAmount)}</span>
                </div>
                <div class="flex justify-between rounded-lg bg-slate-50 p-3">
                  <span class="text-slate-600">Warehouse GRN Value</span>
                  <span class="font-mono font-semibold text-slate-900 tabular-nums">${matchedGRN ? formatCurrencyExact(matchedGRN.acceptedValue) : 'Awaiting GRN'}</span>
                </div>
                <div class="flex justify-between rounded-lg bg-slate-50 p-3">
                  <span class="text-slate-600">Your Invoice Amount</span>
                  <span id="preview-billed-amt" class="font-mono font-semibold text-blue-700 tabular-nums">${formatCurrencyExact(billedAmount)}</span>
                </div>
                <div id="preview-match-alert" class="alert ${poDelta === 0 && matchedGRN ? 'alert-emerald' : 'alert-amber'}">
                  ${
                    !matchedGRN
                      ? `<p>Note: Warehouse Goods Receipt has not been logged for ${escapeHtml(selectedPO.id)} yet. Invoice will enter review as <strong>Pending GRN</strong>.</p>`
                      : poDelta === 0
                        ? `<p><strong>Clean 3-Way Match:</strong> Billed total matches both PO and GRN (${escapeHtml(matchedGRN.id)}). Fast-track approval eligible.</p>`
                        : `<p><strong>Variance Warning:</strong> Invoice differs from PO value by <span class="font-mono font-semibold">${formatCurrencyExact(poDelta)}</span>. Buyer AP will flag for manual review.</p>`
                  }
                </div>
              </div>`
        }
      </div>
    </div>
  `;

  return {
    html,
    bind: (root) => {
      root.querySelector('#inv-po-select')?.addEventListener('change', (e) => {
        const nextId = e.target.value;
        vendorUiState.invoiceSubmit.poId = nextId;
        const po = eligiblePOs.find((p) => p.id === nextId);
        if (po) vendorUiState.invoiceSubmit.billedAmount = po.totalAmount;
        rerender();
      });
      root.querySelector('#inv-number-input')?.addEventListener('input', (e) => {
        vendorUiState.invoiceSubmit.invoiceNumber = e.target.value;
      });
      root.querySelector('#inv-due-input')?.addEventListener('input', (e) => {
        vendorUiState.invoiceSubmit.dueDate = e.target.value;
      });
      root.querySelector('#inv-tax-input')?.addEventListener('input', (e) => {
        vendorUiState.invoiceSubmit.taxAmount = Number(e.target.value);
      });
      root.querySelector('#inv-notes-input')?.addEventListener('input', (e) => {
        vendorUiState.invoiceSubmit.notes = e.target.value;
      });
      root.querySelector('#inv-billed-input')?.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        vendorUiState.invoiceSubmit.billedAmount = val;
        const previewEl = root.querySelector('#preview-billed-amt');
        if (previewEl) previewEl.textContent = formatCurrencyExact(val);
        const alertEl = root.querySelector('#preview-match-alert');
        if (alertEl && selectedPO) {
          const delta = val - selectedPO.totalAmount;
          if (!matchedGRN) {
            alertEl.className = 'alert alert-amber';
            alertEl.innerHTML = `<p>Note: Warehouse Goods Receipt has not been logged for ${escapeHtml(selectedPO.id)} yet. Invoice will enter review as <strong>Pending GRN</strong>.</p>`;
          } else if (delta === 0) {
            alertEl.className = 'alert alert-emerald';
            alertEl.innerHTML = `<p><strong>Clean 3-Way Match:</strong> Billed total matches both PO and GRN (${escapeHtml(matchedGRN.id)}). Fast-track approval eligible.</p>`;
          } else {
            alertEl.className = 'alert alert-amber';
            alertEl.innerHTML = `<p><strong>Variance Warning:</strong> Invoice differs from PO value by <span class="font-mono font-semibold">${formatCurrencyExact(delta)}</span>. Buyer AP will flag for manual review.</p>`;
          }
        }
      });

      root.querySelector('#vendor-inv-submit-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedPO) return;
        store.submitVendorInvoice({
          poId: selectedPO.id,
          invoiceNumber: vendorUiState.invoiceSubmit.invoiceNumber,
          billedAmount: Number(vendorUiState.invoiceSubmit.billedAmount ?? selectedPO.totalAmount),
          taxAmount: Number(vendorUiState.invoiceSubmit.taxAmount || 0),
          dueDate: vendorUiState.invoiceSubmit.dueDate,
          notes: vendorUiState.invoiceSubmit.notes,
        });
        vendorUiState.invoiceSubmit.invoiceNumber = `INV-2026-${Math.floor(508 + Math.random() * 90)}`;
        vendorUiState.invoiceSubmit.billedAmount = null;
        vendorUiState.invoiceSubmit.notes = '';
        navigate('/vendor/invoices');
      });
    },
  };
}

/* 7. INVOICE HISTORY */
export function renderVendorInvoiceHistoryPage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const { search, status } = vendorUiState.invoices;
  const q = search.trim().toLowerCase();

  const filtered = snapshot.invoices
    .filter((inv) => inv.vendorId === vendorId)
    .filter((inv) => {
      const matchesStatus = status === 'All' || inv.status === status;
      const matchesSearch =
        !q || inv.invoiceNumber.toLowerCase().includes(q) || inv.poId.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

  const openInspectModal = (inv) => {
    openModal({
      title: `Invoice Details · ${inv.invoiceNumber}`,
      subtitle: `Submitted ${formatDate(inv.submittedDate)} · Status: ${inv.status}`,
      size: 'xl',
      bodyHtml: `
        <div class="space-y-4">
          ${renderThreeWayMatchCard(inv)}
          ${
            inv.rejectionReason
              ? `<div class="alert alert-red" style="display:block;">
                  <p class="font-semibold">Buyer Rejection Feedback</p>
                  <p class="mt-1">${escapeHtml(inv.rejectionReason)}</p>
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
        tableId: 'vendor-invoices',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search invoice number or PO...',
        filterOptions: ['All', 'Pending', 'Under Review', 'Overdue', 'Approved', 'Rejected', 'Paid'],
        activeFilter: status,
        columns: [
          {
            header: 'Invoice #',
            render: (inv) => `
              <div>
                <p class="font-mono text-xs font-semibold text-slate-900">${escapeHtml(inv.invoiceNumber)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(inv.poId)}</p>
              </div>
            `,
          },
          {
            header: 'Submitted / Due',
            render: (inv) => `
              <div>
                <p class="text-slate-800 tabular-nums">${formatDate(inv.submittedDate)}</p>
                <p class="text-xs text-slate-500 tabular-nums">Due ${formatDate(inv.dueDate)}</p>
              </div>
            `,
          },
          {
            header: 'Billed Amount',
            align: 'right',
            render: (inv) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrencyExact(inv.billedAmount)}</span>`,
          },
          {
            header: '3-Way Match',
            render: (inv) => renderStatusBadge(inv.matchStatus),
          },
          {
            header: 'Approval Status',
            render: (inv) => renderStatusBadge(inv.status),
          },
          {
            header: 'Details',
            align: 'right',
            render: (inv) => `
              <button type="button" data-inv-id="${escapeHtml(inv.id)}" class="btn btn-sm btn-outline">
                ${icon('file-search', 'icon-sm')}
                <span>Inspect</span>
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
      bindVendorTableControls(root, vendorUiState.invoices, rerender);
      root.querySelectorAll('[data-inv-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inv = snapshot.invoices.find((i) => i.id === btn.getAttribute('data-inv-id'));
          if (inv) openInspectModal(inv);
        });
      });
    },
  };
}

/* 8. PAYMENT TRACKING */
export function renderVendorPaymentTrackingPage({ rerender }) {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const myPayments = snapshot.payments.filter((p) => p.vendorId === vendorId);
  const myInvoices = snapshot.invoices.filter((i) => i.vendorId === vendorId);
  const myInvMap = new Map(myInvoices.map((i) => [i.id, i]));
  const { search, status } = vendorUiState.payments;
  const q = search.trim().toLowerCase();

  const pendingAmount = myPayments
    .filter((p) => !['Paid', 'Rejected'].includes(p.status))
    .reduce((s, p) => s + (p.amount > 0 ? p.amount : myInvMap.get(p.invoiceId)?.billedAmount || 0), 0);
  const settledAmount = myPayments.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);

  const filtered = myPayments.filter((p) => {
    const matchesStatus = status === 'All' || p.status === status;
    const matchesSearch =
      !q ||
      p.id.toLowerCase().includes(q) ||
      p.invoiceNumber.toLowerCase().includes(q) ||
      p.poId.toLowerCase().includes(q) ||
      p.referenceCode.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const html = `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm-grid-3 gap-4">
        ${renderStatCard({
          title: 'Pending Payouts',
          value: formatCurrency(pendingAmount),
          subtitle: 'Approved & pending disbursement',
          iconName: 'clock',
          accent: 'amber',
        })}
        ${renderStatCard({
          title: 'Received Payouts',
          value: formatCurrency(settledAmount),
          subtitle: 'Settled to corporate bank account',
          iconName: 'dollar-sign',
          accent: 'emerald',
        })}
        ${renderStatCard({
          title: 'Tracked Remittances',
          value: myPayments.length,
          subtitle: 'NEFT & RTGS transactions',
          iconName: 'credit-card',
          accent: 'blue',
        })}
      </div>

      ${renderDataTable({
        tableId: 'vendor-payments',
        data: filtered,
        searchQuery: search,
        searchPlaceholder: 'Search payment ID, invoice #, PO #, or reference...',
        filterOptions: ['All', 'Pending', 'Overdue', 'Rejected', 'Paid'],
        activeFilter: status,
        columns: [
          {
            header: 'Payment / Invoice',
            render: (p) => `
              <div>
                <p class="font-mono text-xs font-semibold text-slate-900">${escapeHtml(p.id)} · ${escapeHtml(p.invoiceNumber)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(p.poId)}</p>
              </div>
            `,
          },
          {
            header: 'Payment Method & Ref',
            render: (p) => `
              <div>
                <p class="text-slate-800">${escapeHtml(p.method)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(p.referenceCode)}</p>
              </div>
            `,
          },
          {
            header: 'Payment Date',
            render: (p) => `<span class="tabular-nums ${p.paidDate ? 'text-emerald-700 font-medium' : 'text-slate-400'}">${p.paidDate ? formatDate(p.paidDate) : '—'}</span>`,
          },
          {
            header: 'Payout Amount',
            align: 'right',
            render: (p) => `<span class="font-mono font-semibold text-slate-900 tabular-nums">${formatCurrencyExact(p.amount)}</span>`,
          },
          {
            header: 'Status',
            render: (p) => renderStatusBadge(p.status),
          },
        ],
      })}
    </div>
  `;

  return {
    html,
    bind: (root) => bindVendorTableControls(root, vendorUiState.payments, rerender),
  };
}

/* 9. PERFORMANCE OVERVIEW */
export function renderVendorPerformanceOverviewPage() {
  const { user, snapshot } = store;
  const vendorId = user?.vendorId || 'V001';
  const vendor = snapshot.vendors.find((v) => v.id === vendorId);

  const myCompletedDeals = snapshot.purchaseOrders.filter(
    (po) => po.vendorId === vendorId && (po.status === 'Closed' || po.status === 'Delivered')
  );
  const myRatings = snapshot.dealRatings.filter((r) => r.vendorId === vendorId);

  const count = myRatings.length;
  const avg = count
    ? {
        overall: myRatings.reduce((s, r) => s + r.overallRating, 0) / count,
        delivery: myRatings.reduce((s, r) => s + r.deliveryRating, 0) / count,
        quality: myRatings.reduce((s, r) => s + r.qualityRating, 0) / count,
        communication: myRatings.reduce((s, r) => s + r.communicationRating, 0) / count,
        pricing: myRatings.reduce((s, r) => s + r.pricingRating, 0) / count,
        rehireRate: Math.round((myRatings.filter((r) => r.wouldRehire).length / count) * 100),
      }
    : { overall: 0, delivery: 0, quality: 0, communication: 0, pricing: 0, rehireRate: 0 };

  const overallScore = Number(vendor?.overallScore ?? 0);
  const onTimeRate = vendor?.onTimeRate ?? 0;
  const qualityScore = vendor?.qualityScore ?? 0;
  const fulfilmentRate = vendor?.fulfilmentRate ?? 0;
  const invoiceAccuracy = vendor?.invoiceAccuracy ?? 0;

  const chartSeries =
    VENDOR_PORTAL_MONTHLY_SERIES.length > 0
      ? VENDOR_PORTAL_MONTHLY_SERIES.map((pt) => ({
          label: pt.month,
          onTimeRate: pt.onTimeRate,
          qualityScore: pt.qualityScore,
          invoiceAccuracy: pt.invoiceAccuracy,
        }))
      : myRatings.length > 0
        ? [...myRatings].reverse().map((r) => ({
            label: r.poId,
            onTimeRate: r.deliveryRating * 20,
            qualityScore: r.qualityRating * 20,
            invoiceAccuracy: Math.round(r.overallRating * 20),
          }))
        : [
            {
              label: vendor?.shortName || vendor?.name || vendorId,
              onTimeRate,
              qualityScore,
              invoiceAccuracy,
            },
          ];

  const html = `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm-grid-2 xl-grid-4 gap-4">
        ${renderStatCard({
          title: 'Overall Partner Score',
          value: `${overallScore.toFixed(1)}%`,
          subtitle: `Formula: 40% Del · 30% QA · 20% Ful · 10% Inv`,
          iconName: 'award',
          accent: 'purple',
        })}
        ${renderStatCard({
          title: 'Vendor Directory Rating',
          value: `${vendor?.rating ?? Math.round(overallScore)}%`,
          subtitle:
            myRatings.length > 0
              ? `★ ${avg.overall.toFixed(1)}/5 across ${myRatings.length} rated deal${myRatings.length === 1 ? '' : 's'}`
              : `${vendor?.location || 'India'} · ${vendor?.status || 'Active'}`,
          iconName: 'star',
          accent: 'amber',
        })}
        ${renderStatCard({
          title: 'Delivery & Fulfilment',
          value: `${onTimeRate}% · ${fulfilmentRate}%`,
          subtitle: 'Delivery (40%) · Fulfilment (20%)',
          iconName: 'truck',
          accent: 'blue',
        })}
        ${renderStatCard({
          title: 'Quality & Invoice Accuracy',
          value: `${qualityScore}% · ${invoiceAccuracy}%`,
          subtitle: 'Quality (30%) · Invoice Accuracy (10%)',
          iconName: 'check-circle-2',
          accent: 'emerald',
        })}
      </div>

      <div class="grid grid-cols-1 lg-grid-12 gap-6">
        <div class="card card-p6 lg-col-span-5 space-y-5">
          <div class="flex items-start justify-between gap-3 border-b pb-4">
            <div>
              <h2 class="section-title">Vendor Rating After Deals</h2>
              <p class="section-subtitle">Verified Buyer evaluations recorded upon deal completion</p>
            </div>
            ${
              myRatings.length > 0
                ? `<span class="status-badge badge-emerald">
                    ${icon('thumbs-up', 'icon-sm')}
                    <span>${avg.rehireRate}% Re-hire</span>
                  </span>`
                : ''
            }
          </div>

          <div class="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
            <div>
              <p class="font-display text-3xl font-bold text-slate-900 tabular-nums">${avg.overall.toFixed(1)}</p>
              <p class="text-xs text-slate-500">out of 5.0</p>
            </div>
            <div class="space-y-1">
              ${renderStarDisplay(avg.overall, 'md', false)}
              <p class="text-xs text-slate-600">
                Based on ${myRatings.length} completed deal review${myRatings.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div class="space-y-3">
            ${[
              { label: 'Delivery Timeliness', score: avg.delivery },
              { label: 'Product / Service Quality', score: avg.quality },
              { label: 'Communication & Updates', score: avg.communication },
              { label: 'Pricing & Value', score: avg.pricing },
            ]
              .map(
                (item) => `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-slate-700">${escapeHtml(item.label)}</span>
                  <span class="font-mono font-semibold text-slate-900 tabular-nums">${item.score.toFixed(1)} / 5.0</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${(item.score / 5) * 100}%;"></div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="card card-p6 lg-col-span-7 space-y-4">
          <div class="card-header">
            <div>
              <h2 class="section-title">Completed Deals &amp; Post-Deal Ratings</h2>
              <p class="section-subtitle">Deal-by-deal Buyer ratings and review feedback after order settlement</p>
            </div>
            <span class="text-slate-400">${icon('file-check-2', 'icon-md')}</span>
          </div>

          ${
            myCompletedDeals.length === 0 && myRatings.length === 0
              ? `<div class="empty-box h-60 text-sm text-slate-500">
                  No completed deals or post-deal vendor ratings yet. Once a Purchase Order is delivered or settled and rated by the Buyer, your deal ratings will appear here.
                </div>`
              : `<div class="space-y-3 max-h-80">
                  ${myCompletedDeals
                    .map((po) => {
                      const rating = myRatings.find((r) => r.poId === po.id);
                      return `
                      <div class="rounded-xl border p-4 space-y-2.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="font-mono text-xs font-semibold text-blue-600">${escapeHtml(po.id)}</span>
                            ${renderStatusBadge(po.status)}
                          </div>
                          <span class="font-mono text-xs font-semibold text-slate-900 tabular-nums">${formatCurrency(po.totalAmount)}</span>
                        </div>
                        <p class="text-sm font-semibold text-slate-900">${escapeHtml(po.title)}</p>
                        ${
                          rating
                            ? `<div class="rounded-lg bg-slate-50 p-3 space-y-2">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                  ${renderStarDisplay(rating.overallRating, 'sm')}
                                  <span class="text-xs text-slate-500">Rated by ${escapeHtml(rating.ratedBy)} · ${formatDate(rating.ratedDate)}</span>
                                </div>
                                <div class="flex flex-wrap gap-3 text-[11px] text-slate-600 font-mono">
                                  <span>Delivery: ${rating.deliveryRating}/5</span>
                                  <span>Quality: ${rating.qualityRating}/5</span>
                                  <span>Comm: ${rating.communicationRating}/5</span>
                                  <span>Price: ${rating.pricingRating}/5</span>
                                </div>
                                ${
                                  rating.comment
                                    ? `<p class="flex items-start gap-1.5 text-xs text-slate-700 pt-1">
                                        ${icon('message-square-text', 'icon-sm')}
                                        <span>&ldquo;${escapeHtml(rating.comment)}&rdquo;</span>
                                      </p>`
                                    : ''
                                }
                              </div>`
                            : `<p class="text-xs text-slate-500">Deal completed — awaiting Buyer post-deal star rating.</p>`
                        }
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>

      <div class="card card-p5">
        <div class="card-header">
          <div>
            <h2 class="section-title">Performance Scorecard &amp; Deal Rating History</h2>
            <p class="section-subtitle">Progression across delivery timeliness, quality rating, and overall deal score (0–100%)</p>
          </div>
        </div>
        ${
          VENDOR_PORTAL_MONTHLY_SERIES.length > 0 || myRatings.length >= 2
            ? `<div class="mt-4 h-72 w-full">
                ${renderLineChartSvg({
                  data: chartSeries,
                  labelKey: 'label',
                  series: [
                    { key: 'onTimeRate', name: 'On-Time Delivery %', color: '#2563EB', darkColor: '#60A5FA' },
                    { key: 'qualityScore', name: 'Quality Score %', color: '#16A34A', darkColor: '#34D399' },
                    { key: 'invoiceAccuracy', name: 'Overall / Accuracy %', color: '#7C3AED', darkColor: '#A78BFA' },
                  ],
                  domainMin: 0,
                  domainMax: 100,
                })}
              </div>`
            : `<div class="mt-4 h-72 w-full">
                ${renderBarChartSvg({
                  data: [
                    { metric: 'Delivery (40%)', score: onTimeRate },
                    { metric: 'Quality (30%)', score: qualityScore },
                    { metric: 'Fulfilment (20%)', score: fulfilmentRate },
                    { metric: 'Invoice Acc. (10%)', score: invoiceAccuracy },
                    { metric: 'Overall Score', score: overallScore },
                  ],
                  labelKey: 'metric',
                  series: [{ key: 'score', name: 'Score (%)', color: '#2563EB', darkColor: '#60A5FA' }],
                  domainMax: 100,
                  valueFormatter: (v) => `${v}%`,
                  showLegend: false,
                })}
              </div>`
        }
      </div>
    </div>
  `;

  return { html, bind: (root) => bindChartTooltips(root) };
}

/* 10. VENDOR COMPARISON & PRIOR CLIENT BACKGROUND */
export function renderVendorComparisonPage({ rerender }) {
  const { vendors } = store.snapshot;
  const { comparisonProfiles } = store;

  const vendorById = new Map(vendors.map((v) => [v.id, v]));

  const normalizeProfile = (p) => {
    const linkedVendor = vendorById.get(p.vendorId);
    const category = p.category || linkedVendor?.category || 'Industrial & Logistics';
    const usualProducts =
      Array.isArray(p.usualProducts) && p.usualProducts.length > 0
        ? p.usualProducts
        : Array.isArray(linkedVendor?.usualProducts) && linkedVendor.usualProducts.length > 0
          ? linkedVendor.usualProducts
          : CATEGORY_DEFAULT_PRODUCTS[category] || ['General Procurement Supplies'];
    const previousPerformance =
      Array.isArray(p.previousPerformance) && p.previousPerformance.length > 0
        ? p.previousPerformance
        : linkedVendor?.previousPerformance || [];

    return {
      ...p,
      relationshipStage: p.relationshipStage || p.relationshipStatus || 'Approved Partner',
      priceCompetitivenessScore: p.priceCompetitivenessScore ?? p.priceScore ?? 85,
      avgPriceVsMarket: p.avgPriceVsMarket || p.priceBenchmarkLabel || 'Standard Market Pricing',
      volumeDiscountTier: p.volumeDiscountTier || 'Standard Partner Tier',
      qualityScore: p.qualityScore ?? 0,
      onTimeRate: p.onTimeRate ?? p.onTimeDeliveryScore ?? 0,
      invoiceAccuracy: p.invoiceAccuracy ?? p.complianceScore ?? 0,
      overallScore:
        p.overallScore ??
        Number(
          (
            (p.onTimeDeliveryScore || 0) * 0.4 +
            (p.qualityScore || 0) * 0.3 +
            (p.complianceScore || 0) * 0.3
          ).toFixed(1)
        ),
      defectRatePercent: p.defectRatePercent ?? p.defectRatePct ?? 0.5,
      avgLeadTimeDays: p.avgLeadTimeDays ?? p.leadTimeDays ?? 5,
      warrantyCoverage: p.warrantyCoverage || `${p.warrantyMonths || 12}-Month SLA Warranty`,
      yearsInOperation: p.yearsInOperation ?? p.yearsInBusiness ?? 5,
      riskTier: p.riskTier || p.riskLevel || 'Low Risk',
      certifications: p.certifications || ['ISO 9001:2015'],
      keyBenefits: p.keyBenefits || [],
      tradeOffs: p.tradeOffs || [],
      priorDeliveries: p.priorDeliveries || [],
      usualProducts,
      previousPerformance,
    };
  };

  const map = new Map();
  for (const raw of comparisonProfiles) {
    const p = normalizeProfile(raw);
    map.set(p.vendorId, p);
  }
  for (const v of vendors) {
    if (!map.has(v.id)) {
      map.set(
        v.id,
        normalizeProfile({
          vendorId: v.id,
          vendorName: v.name,
          category: v.category,
          relationshipStage:
            v.status === 'Active'
              ? 'Approved Partner'
              : v.status === 'Inactive'
                ? 'Pre-Evaluation Candidate'
                : 'Under Review',
          priceCompetitivenessScore: Math.max(65, Math.min(98, Math.round(v.invoiceAccuracy || 85))),
          avgPriceVsMarket: 'Contracted Rate',
          volumeDiscountTier: 'Standard Partner Tier',
          qualityScore: v.qualityScore,
          onTimeRate: v.onTimeRate,
          invoiceAccuracy: v.invoiceAccuracy,
          overallScore: v.overallScore,
          defectRatePercent: Number(Math.max(0.2, (100 - v.qualityScore) * 0.1).toFixed(1)),
          avgLeadTimeDays: v.onTimeRate >= 90 ? 4 : 7,
          paymentTerms: v.paymentTerms,
          warrantyCoverage: 'Contracted SLA',
          yearsInOperation: 6,
          certifications: ['ISO 9001:2015', 'GST Verified'],
          riskTier:
            v.overallScore >= 85 ? 'Low Risk' : v.overallScore >= 75 ? 'Moderate Risk' : 'Elevated Risk',
          keyBenefits: [
            `Active supplier on ${v.paymentTerms} payment terms (${v.location || 'India'})`,
            `Weighted composite performance: ${Number(v.overallScore || 0).toFixed(1)}%`,
          ],
          tradeOffs: ['Add prior external client delivery logs below to enrich pre-evaluation history'],
          usualProducts:
            v.usualProducts && v.usualProducts.length > 0
              ? v.usualProducts
              : CATEGORY_DEFAULT_PRODUCTS[v.category] || ['General Procurement Supplies'],
          previousPerformance: v.previousPerformance || [],
          priorDeliveries: (v.deliveryHistory || []).map((dh, idx) => ({
            id: dh.id || `HIST-${v.id}-${idx + 1}`,
            clientCompany: dh.clientOrFacility || 'Enterprise Buyer Plant',
            industry: dh.industry || v.category,
            contractTitle: `${dh.productsDelivered} (${dh.quantitySummary || 'Standard Lot'})`,
            deliveryDate: dh.date,
            contractValue: dh.contractValue || 40000,
            onTimeDelivered: Number(dh.daysVariance || 0) <= 0,
            outcome: dh.outcome || 'Verified On-Time',
            daysVariance: Number(dh.daysVariance || 0),
            qualityRating: Number(dh.qualityRating || v.qualityScore || 90),
            clientFeedback: dh.note || 'Delivered as per agreed inspection standards.',
          })),
        })
      );
    }
  }
  const allProfiles = Array.from(map.values());

  const openAddProfileModal = () => {
    openModal({
      title: 'Add Vendor Comparison Profile',
      subtitle: 'Enter pricing, quality metrics, benefits, and trade-offs for pre-order evaluation.',
      size: 'lg',
      bodyHtml: `
        <form id="vc-add-profile-form" class="space-y-4">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Vendor Name</label>
              <input name="vendorName" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">Category</label>
              <input name="category" type="text" required value="Industrial & Logistics" class="input" />
            </div>
            <div>
              <label class="field-label">Price Score (0-100)</label>
              <input name="priceCompetitivenessScore" type="number" min="1" max="100" required value="88" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Pricing vs. Market</label>
              <input name="avgPriceVsMarket" type="text" required value="Market Competitive" class="input" />
            </div>
            <div>
              <label class="field-label">Quality Score (0-100)</label>
              <input name="qualityScore" type="number" min="1" max="100" required value="90" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">On-Time Rate (%)</label>
              <input name="onTimeRate" type="number" min="1" max="100" required value="92" class="input font-mono" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Key Benefits (one per line)</label>
              <textarea name="benefitsText" rows="3" class="textarea">Competitive unit pricing
Dedicated account lead</textarea>
            </div>
            <div>
              <label class="field-label">Trade-Offs (one per line)</label>
              <textarea name="tradeOffsText" rows="3" class="textarea">Requires 5-day advance booking</textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" id="vc-prof-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-primary">Save Evaluation Profile</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#vc-prof-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#vc-add-profile-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const onTimeRate = Number(fd.get('onTimeRate') || 92);
          const qualityScore = Number(fd.get('qualityScore') || 90);
          const invoiceAccuracy = 94;
          const maxCandNum = comparisonProfiles.reduce((max, p) => {
            const match = /^CAND-(\d+)$/i.exec(String(p.vendorId || ''));
            return match ? Math.max(max, Number.parseInt(match[1], 10)) : max;
          }, 200);
          const id = `CAND-${maxCandNum + 1}`;
          const created = {
            vendorId: id,
            vendorName: String(fd.get('vendorName') || '').trim(),
            category: String(fd.get('category') || 'Logistics & Freight'),
            relationshipStage: 'Pre-Evaluation Candidate',
            priceCompetitivenessScore: Number(fd.get('priceCompetitivenessScore') || 88),
            avgPriceVsMarket: String(fd.get('avgPriceVsMarket') || 'Market Competitive'),
            volumeDiscountTier: '5% above $50k',
            qualityScore,
            onTimeRate,
            invoiceAccuracy,
            overallScore: Math.round((onTimeRate + qualityScore + invoiceAccuracy) / 3),
            defectRatePercent: 0.8,
            avgLeadTimeDays: 5,
            paymentTerms: 'Net 30',
            warrantyCoverage: '12-Month Standard SLA',
            yearsInOperation: 6,
            certifications: ['ISO 9001'],
            riskTier: 'Low Risk',
            keyBenefits: String(fd.get('benefitsText') || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
            tradeOffs: String(fd.get('tradeOffsText') || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
            priorDeliveries: [],
          };
          store.addComparisonProfile(created);
          if (!vendorUiState.comparison.vendorAId) vendorUiState.comparison.vendorAId = created.vendorId;
          else vendorUiState.comparison.vendorBId = created.vendorId;
          vendorUiState.comparison.activeBackgroundId = created.vendorId;
          closeModal();
          rerender();
        });
      },
    });
  };

  if (allProfiles.length === 0) {
    return {
      html: `
        <div class="space-y-6">
          <div class="card p-8 text-center space-y-4">
            <div class="stat-icon accent-blue" style="margin:0 auto;width:3rem;height:3rem;border-radius:0.75rem;">
              ${icon('scale', 'icon-xl')}
            </div>
            <div style="margin:0 auto;max-width:32rem;" class="space-y-1.5">
              <h2 class="font-display text-lg font-bold text-slate-900">No Vendors Available for Comparison Yet</h2>
              <p class="text-sm text-slate-500">
                Add vendors in Buyer Vendor Management or add pre-evaluation vendor profiles below to compare price, quality, benefits, and prior deliveries for other companies.
              </p>
            </div>
            <button type="button" id="vc-empty-add-btn" class="btn btn-lg btn-gradient">
              ${icon('plus', 'icon-md')}
              <span>Add Vendor for Evaluation</span>
            </button>
          </div>
        </div>
      `,
      bind: (root) => {
        root.querySelector('#vc-empty-add-btn')?.addEventListener('click', openAddProfileModal);
      },
    };
  }

  const cs = vendorUiState.comparison;
  const vendorA = allProfiles.find((v) => v.vendorId === cs.vendorAId) || allProfiles[0];
  const vendorB = allProfiles.find((v) => v.vendorId === cs.vendorBId) || allProfiles[1] || allProfiles[0];
  const dossierVendor =
    allProfiles.find((v) => v.vendorId === cs.activeBackgroundId) || vendorB || vendorA;

  const categories = ['All', ...Array.from(new Set(allProfiles.map((v) => v.category)))];
  const q = cs.searchQuery.trim().toLowerCase();
  const filteredDirectory = allProfiles.filter((v) => {
    const matchesCat = cs.categoryFilter === 'All' || v.category === cs.categoryFilter;
    const matchesSearch =
      !q ||
      v.vendorName.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      v.priorDeliveries.some(
        (d) => d.clientCompany.toLowerCase().includes(q) || d.contractTitle.toLowerCase().includes(q)
      );
    return matchesCat && matchesSearch;
  });

  const sameVendor = vendorA.vendorId === vendorB.vendorId;
  const comparisonChartData = [
    {
      metric: 'Price Value',
      a: vendorA.priceCompetitivenessScore,
      b: vendorB.priceCompetitivenessScore,
    },
    { metric: 'Quality', a: vendorA.qualityScore, b: vendorB.qualityScore },
    { metric: 'On-Time %', a: vendorA.onTimeRate, b: vendorB.onTimeRate },
    { metric: 'Invoice Acc.', a: vendorA.invoiceAccuracy, b: vendorB.invoiceAccuracy },
    { metric: 'Overall Score', a: vendorA.overallScore, b: vendorB.overallScore },
  ];

  const priceWinner =
    vendorA.priceCompetitivenessScore >= vendorB.priceCompetitivenessScore ? vendorA : vendorB;
  const qualityWinner = vendorA.qualityScore >= vendorB.qualityScore ? vendorA : vendorB;
  const deliveryWinner = vendorA.onTimeRate >= vendorB.onTimeRate ? vendorA : vendorB;

  const openLogDeliveryModal = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    openModal({
      title: `Log Prior Delivery · ${dossierVendor.vendorName}`,
      subtitle: 'Record verified performance for another client company.',
      bodyHtml: `
        <form id="vc-prior-del-form" class="space-y-4">
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Client Company</label>
              <input name="clientCompany" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">Industry</label>
              <input name="industry" type="text" required value="Manufacturing" class="input" />
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Contract Delivered</label>
              <input name="contractTitle" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">Delivery Date</label>
              <input name="deliveryDate" type="date" required value="${todayStr}" class="input" />
            </div>
            <div>
              <label class="field-label">Contract Value (INR)</label>
              <input name="contractValue" type="number" min="1" required value="50000" class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Outcome</label>
              <select name="outcome" class="select">
                <option value="Verified On-Time">Verified On-Time</option>
                <option value="Minor Delay">Minor Delay</option>
                <option value="Quality Escalation">Quality Escalation</option>
              </select>
            </div>
            <div>
              <label class="field-label">Quality Rating (0-100)</label>
              <input name="qualityRating" type="number" min="1" max="100" required value="94" class="input font-mono" />
            </div>
          </div>
          <div>
            <label class="field-label">Verified Client Feedback</label>
            <textarea name="clientFeedback" rows="2" required class="textarea"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" id="vc-del-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-primary">Save Prior Delivery</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#vc-del-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#vc-prior-del-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const outcome = String(fd.get('outcome') || 'Verified On-Time');
          store.addPriorClientDelivery(dossierVendor, {
            id: `HIST-${Date.now().toString().slice(-4)}`,
            clientCompany: String(fd.get('clientCompany') || '').trim(),
            industry: String(fd.get('industry') || '').trim(),
            contractTitle: String(fd.get('contractTitle') || '').trim(),
            deliveryDate: String(fd.get('deliveryDate') || todayStr),
            contractValue: Number(fd.get('contractValue') || 0),
            onTimeDelivered: outcome === 'Verified On-Time',
            outcome,
            daysVariance: 0,
            qualityRating: Number(fd.get('qualityRating') || 94),
            clientFeedback: String(fd.get('clientFeedback') || '').trim(),
          });
          closeModal();
          rerender();
        });
      },
    });
  };

  const html = `
    <div class="space-y-6">
      <!-- Control Bar -->
      <div class="card card-p5 space-y-4">
        <div class="flex flex-col lg-flex-row gap-3">
          <div>
            <h2 class="section-title">Vendor Pre-Evaluation, Comparison &amp; Prior Client Background</h2>
            <p class="section-subtitle">
              Analyze supplier history across previous client companies and compare price, quality, delivery speed, and benefits before awarding orders.
            </p>
          </div>
          <button type="button" id="vc-add-btn" class="btn btn-sm btn-primary shrink-0">
            ${icon('plus', 'icon-sm')}
            <span>Add Vendor for Comparison</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md-grid-2 gap-4 pt-2 border-t">
          <div>
            <label class="field-label">Primary Vendor (A)</label>
            <select id="vc-select-a" class="select bg-slate-50 font-medium">
              ${allProfiles
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v.vendorId)}" ${v.vendorId === vendorA.vendorId ? 'selected' : ''}>${escapeHtml(v.vendorName)} — ${escapeHtml(v.category)} (${escapeHtml(v.relationshipStage)})</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Compared Vendor / Candidate (B)</label>
            <select id="vc-select-b" class="select bg-slate-50 font-medium">
              ${allProfiles
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v.vendorId)}" ${v.vendorId === vendorB.vendorId ? 'selected' : ''}>${escapeHtml(v.vendorName)} — ${escapeHtml(v.category)} (${escapeHtml(v.relationshipStage)})</option>`
                )
                .join('')}
            </select>
          </div>
        </div>
      </div>

      <!-- Category Advantage Summary -->
      <div class="grid grid-cols-1 sm-grid-3 gap-4">
        <div class="card card-p5">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-slate-500">Best Price Advantage</p>
            <span class="text-blue-600">${icon('dollar-sign', 'icon-md')}</span>
          </div>
          <p class="mt-2 font-display text-lg font-bold text-slate-900 truncate">${escapeHtml(priceWinner.vendorName)}</p>
          <p class="mt-1 text-xs text-slate-600">Score ${priceWinner.priceCompetitivenessScore}/100 · ${escapeHtml(priceWinner.avgPriceVsMarket)}</p>
        </div>
        <div class="card card-p5">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-slate-500">Highest Quality &amp; Lowest Defects</p>
            <span class="text-purple-600">${icon('award', 'icon-md')}</span>
          </div>
          <p class="mt-2 font-display text-lg font-bold text-slate-900 truncate">${escapeHtml(qualityWinner.vendorName)}</p>
          <p class="mt-1 text-xs text-slate-600">Quality ${qualityWinner.qualityScore}/100 · ${qualityWinner.defectRatePercent}% defect rate</p>
        </div>
        <div class="card card-p5">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-slate-500">Top Delivery Reliability</p>
            <span class="text-emerald-600">${icon('trending-up', 'icon-md')}</span>
          </div>
          <p class="mt-2 font-display text-lg font-bold text-slate-900 truncate">${escapeHtml(deliveryWinner.vendorName)}</p>
          <p class="mt-1 text-xs text-slate-600">${deliveryWinner.onTimeRate}% On-Time · ${deliveryWinner.avgLeadTimeDays} days avg lead time</p>
        </div>
      </div>

      <!-- Chart + Key Differences Table -->
      <div class="grid grid-cols-1 lg-grid-12 gap-6">
        <div class="card card-p5 lg-col-span-5">
          <div class="border-b pb-3">
            <h3 class="section-title">Price vs. Quality &amp; SLA Chart</h3>
            <p class="section-subtitle">Head-to-head benchmark across key procurement dimensions</p>
          </div>
          <div class="mt-4 h-72 w-full">
            ${renderBarChartSvg({
              data: comparisonChartData,
              labelKey: 'metric',
              series: sameVendor
                ? [{ key: 'a', name: vendorA.vendorName, color: '#2563EB', darkColor: '#60A5FA' }]
                : [
                    { key: 'a', name: vendorA.vendorName, color: '#2563EB', darkColor: '#60A5FA' },
                    { key: 'b', name: vendorB.vendorName, color: '#7C3AED', darkColor: '#A78BFA' },
                  ],
              domainMax: 100,
              valueFormatter: (v) => `${v}`,
            })}
          </div>
        </div>

        <div class="card card-overflow lg-col-span-7">
          <div class="card-header-bordered">
            <div>
              <h3 class="section-title">Key Differences: Price, Quality &amp; Terms</h3>
              <p class="section-subtitle">Side-by-side comparison before selecting a vendor</p>
            </div>
            <span class="text-slate-400">${icon('scale', 'icon-md')}</span>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Criterion</th>
                  <th class="text-blue-700">${escapeHtml(vendorA.vendorName)}</th>
                  <th class="text-purple-700">${escapeHtml(vendorB.vendorName)}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="font-medium text-slate-600">Relationship Stage</td>
                  <td>${renderStatusBadge(vendorA.relationshipStage)}</td>
                  <td>${renderStatusBadge(vendorB.relationshipStage)}</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">Pricing vs. Market</td>
                  <td class="font-mono font-semibold text-slate-900 tabular-nums">${vendorA.priceCompetitivenessScore}/100 (${escapeHtml(vendorA.avgPriceVsMarket)})</td>
                  <td class="font-mono font-semibold text-slate-900 tabular-nums">${vendorB.priceCompetitivenessScore}/100 (${escapeHtml(vendorB.avgPriceVsMarket)})</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">Volume Discounts</td>
                  <td class="text-slate-700">${escapeHtml(vendorA.volumeDiscountTier)}</td>
                  <td class="text-slate-700">${escapeHtml(vendorB.volumeDiscountTier)}</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">Quality &amp; Defect Rate</td>
                  <td class="font-mono tabular-nums text-slate-900">${vendorA.qualityScore}% (${vendorA.defectRatePercent}% defects)</td>
                  <td class="font-mono tabular-nums text-slate-900">${vendorB.qualityScore}% (${vendorB.defectRatePercent}% defects)</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">On-Time &amp; Lead Time</td>
                  <td class="font-mono tabular-nums text-slate-900">${vendorA.onTimeRate}% · ${vendorA.avgLeadTimeDays} days</td>
                  <td class="font-mono tabular-nums text-slate-900">${vendorB.onTimeRate}% · ${vendorB.avgLeadTimeDays} days</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">Payment Terms &amp; Risk</td>
                  <td><span class="font-mono text-xs mr-2">${escapeHtml(vendorA.paymentTerms)}</span>${renderStatusBadge(vendorA.riskTier)}</td>
                  <td><span class="font-mono text-xs mr-2">${escapeHtml(vendorB.paymentTerms)}</span>${renderStatusBadge(vendorB.riskTier)}</td>
                </tr>
                <tr>
                  <td class="font-medium text-slate-600">Usually Delivers</td>
                  <td>
                    <div class="product-chip-list">
                      ${(vendorA.usualProducts || [])
                        .slice(0, 3)
                        .map((prod) => `<span class="product-chip">${escapeHtml(prod)}</span>`)
                        .join('')}
                    </div>
                  </td>
                  <td>
                    <div class="product-chip-list">
                      ${(vendorB.usualProducts || [])
                        .slice(0, 3)
                        .map((prod) => `<span class="product-chip">${escapeHtml(prod)}</span>`)
                        .join('')}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Benefits & Trade-Offs Side-by-Side -->
      <div class="grid grid-cols-1 lg-grid-2 gap-6">
        ${[
          { vendor: vendorA, label: 'Vendor A', accent: 'text-blue-700' },
          { vendor: vendorB, label: 'Vendor B', accent: 'text-purple-700' },
        ]
          .map(
            ({ vendor, label, accent }) => `
          <div class="card card-p5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <p class="text-xs font-semibold ${accent}">${label} · ${vendor.yearsInOperation} yrs in operation</p>
                <h3 class="font-display text-base font-bold text-slate-900">${escapeHtml(vendor.vendorName)}</h3>
              </div>
              ${renderStatusBadge(vendor.riskTier)}
            </div>
            <div>
              <p class="text-xs font-semibold text-emerald-700 mb-2">Key Benefits of ${escapeHtml(vendor.vendorName)}</p>
              <ul class="space-y-2">
                ${vendor.keyBenefits
                  .map(
                    (b) => `
                  <li class="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <span class="text-emerald-600" style="margin-top:0.125rem;flex-shrink:0;">${icon('check-circle-2', 'icon-sm')}</span>
                    <span>${escapeHtml(b)}</span>
                  </li>
                `
                  )
                  .join('')}
              </ul>
            </div>
            <div class="border-t pt-3">
              <p class="text-xs font-semibold text-amber-800 mb-2">Key Differences &amp; Trade-Offs</p>
              <ul class="space-y-1.5">
                ${vendor.tradeOffs
                  .map(
                    (t) => `
                  <li class="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                    <span class="text-amber-600" style="margin-top:0.125rem;flex-shrink:0;">${icon('clock', 'icon-sm')}</span>
                    <span>${escapeHtml(t)}</span>
                  </li>
                `
                  )
                  .join('')}
              </ul>
            </div>
            <div class="border-t pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Certifications: ${escapeHtml(vendor.certifications.join(' · '))}</span>
              <span class="font-medium text-slate-700">${escapeHtml(vendor.warrantyCoverage)}</span>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <!-- Prior Client Background Dossier -->
      <div class="card card-overflow">
        <div class="card-header-bordered lg-flex-row">
          <div>
            <h3 class="section-title">Vendor Background &amp; Previous Deliveries for Other Companies</h3>
            <p class="section-subtitle">
              Verify how each vendor performed for prior external clients before onboarding or placing a PO.
            </p>
          </div>
          <div class="flex flex-col sm-flex-row-start gap-2 min-w-0">
            <div class="search-wrap sm-w-56">
              <span class="input-icon-left">${icon('search', 'icon-sm')}</span>
              <input id="vc-search-input" type="text" value="${escapeHtml(cs.searchQuery)}" placeholder="Search vendor or client company..." class="search-input text-xs" style="padding-top:0.375rem;padding-bottom:0.375rem;" />
            </div>
            <select id="vc-cat-select" class="select text-xs bg-slate-50 font-medium" style="width:auto;max-width:100%;padding:0.375rem 0.75rem;">
              ${categories
                .map((cat) => `<option value="${escapeHtml(cat)}" ${cs.categoryFilter === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`)
                .join('')}
            </select>
            <button type="button" id="vc-log-delivery-btn" class="btn btn-sm btn-outline font-semibold">
              ${icon('plus', 'icon-sm')}
              <span>Log Prior Client Delivery</span>
            </button>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 border-b bg-slate-50 px-5 py-3">
          ${
            filteredDirectory.length === 0
              ? `<span class="text-xs text-slate-500">No vendors match your directory filter. Showing active comparison profile below.</span>`
              : filteredDirectory
                  .map((v) => {
                    const active = dossierVendor.vendorId === v.vendorId;
                    return `
                    <button
                      type="button"
                      data-vc-tab="${escapeHtml(v.vendorId)}"
                      class="btn btn-sm ${active ? 'btn-dark' : 'btn-outline'}"
                    >
                      ${escapeHtml(v.vendorName)}${v.relationshipStage === 'Pre-Evaluation Candidate' ? ' (Candidate)' : ''}
                    </button>
                  `;
                  })
                  .join('')
          }
        </div>

        <div class="p-5 space-y-4">
          <div class="rounded-xl border bg-slate-50 p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3 min-w-0">
                <div class="stat-icon accent-blue">${icon('shield-check', 'icon-lg')}</div>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="font-display text-sm font-bold text-slate-900">${escapeHtml(dossierVendor.vendorName)}</p>
                    ${renderStatusBadge(dossierVendor.relationshipStage)}
                    ${renderStatusBadge(dossierVendor.riskTier)}
                  </div>
                  <p class="mt-0.5 text-xs text-slate-500">
                    ${escapeHtml(dossierVendor.category)} · ${dossierVendor.yearsInOperation} years operating ·
                    ${escapeHtml(dossierVendor.certifications.join(', '))}
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-6 text-right">
                <div>
                  <p class="text-xs text-slate-500">Prior On-Time</p>
                  <p class="font-mono text-sm font-bold text-slate-900 tabular-nums">${dossierVendor.onTimeRate}%</p>
                </div>
                <div>
                  <p class="text-xs text-slate-500">Quality Rating</p>
                  <p class="font-mono text-sm font-bold text-slate-900 tabular-nums">${dossierVendor.qualityScore}/100</p>
                </div>
                <div>
                  <p class="text-xs text-slate-500">Quarterly Trend</p>
                  <p class="font-mono text-sm font-bold text-emerald-700 tabular-nums">${
                    dossierVendor.previousPerformance && dossierVendor.previousPerformance.length >= 2
                      ? `${Number(dossierVendor.previousPerformance[0].overallScore).toFixed(1)}% &rarr; ${Number(dossierVendor.previousPerformance[dossierVendor.previousPerformance.length - 1].overallScore).toFixed(1)}%`
                      : `${Number(dossierVendor.overallScore || 0).toFixed(1)}%`
                  }</p>
                </div>
                <div>
                  <p class="text-xs text-slate-500">Pricing</p>
                  <p class="font-mono text-sm font-bold text-blue-700 tabular-nums">${escapeHtml(dossierVendor.avgPriceVsMarket)}</p>
                </div>
              </div>
            </div>

            <div class="border-t pt-3 flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-slate-500">Products Usually Delivered:</span>
              <div class="product-chip-list">
                ${(dossierVendor.usualProducts || [])
                  .map((prod) => `<span class="product-chip">${escapeHtml(prod)}</span>`)
                  .join('')}
              </div>
            </div>
          </div>

          ${
            dossierVendor.priorDeliveries.length === 0
              ? `<div class="empty-box py-10 text-sm text-slate-500">
                  No prior external client deliveries logged for ${escapeHtml(dossierVendor.vendorName)} yet. Click &ldquo;Log Prior Client Delivery&rdquo; above to record verified reference history.
                </div>`
              : `<div class="table-scroll rounded-xl border">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Previous Client Company</th>
                        <th>Contract Delivered</th>
                        <th>Delivery Date</th>
                        <th class="text-right">Contract Value</th>
                        <th class="text-right">Quality</th>
                        <th>Outcome &amp; Variance</th>
                        <th>Verified Client Feedback</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${dossierVendor.priorDeliveries
                        .map(
                          (del) => `
                        <tr>
                          <td>
                            <div class="flex items-center gap-2">
                              <span class="text-slate-400">${icon('building-2', 'icon-md')}</span>
                              <div>
                                <p class="font-semibold text-slate-900">${escapeHtml(del.clientCompany)}</p>
                                <p class="text-xs text-slate-500">${escapeHtml(del.industry)}</p>
                              </div>
                            </div>
                          </td>
                          <td class="font-medium text-slate-800">${escapeHtml(del.contractTitle)}</td>
                          <td class="tabular-nums text-slate-600 whitespace-nowrap">${formatDate(del.deliveryDate)}</td>
                          <td class="text-right font-mono font-semibold text-slate-900 tabular-nums">${formatCurrency(del.contractValue)}</td>
                          <td class="text-right font-mono font-semibold text-slate-900 tabular-nums">${del.qualityRating}/100</td>
                          <td class="whitespace-nowrap">
                            <div class="space-y-1">
                              ${renderStatusBadge(del.outcome)}
                              <p class="font-mono text-[11px] text-slate-500">
                                ${
                                  del.daysVariance === 0
                                    ? 'Exact schedule'
                                    : del.daysVariance < 0
                                      ? `${Math.abs(del.daysVariance)}d early`
                                      : `+${del.daysVariance}d late`
                                }
                              </p>
                            </div>
                          </td>
                          <td class="text-xs text-slate-600" style="max-width:20rem;">${escapeHtml(del.clientFeedback)}</td>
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
    </div>
  `;

  return {
    html,
    bind: (root) => {
      bindChartTooltips(root);
      root.querySelector('#vc-add-btn')?.addEventListener('click', openAddProfileModal);
      root.querySelector('#vc-select-a')?.addEventListener('change', (e) => {
        cs.vendorAId = e.target.value;
        rerender();
      });
      root.querySelector('#vc-select-b')?.addEventListener('change', (e) => {
        cs.vendorBId = e.target.value;
        cs.activeBackgroundId = e.target.value;
        rerender();
      });
      root.querySelector('#vc-search-input')?.addEventListener('input', (e) => {
        cs.searchQuery = e.target.value;
        rerender();
      });
      root.querySelector('#vc-cat-select')?.addEventListener('change', (e) => {
        cs.categoryFilter = e.target.value;
        rerender();
      });
      root.querySelector('#vc-log-delivery-btn')?.addEventListener('click', openLogDeliveryModal);
      root.querySelectorAll('[data-vc-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cs.activeBackgroundId = btn.getAttribute('data-vc-tab');
          rerender();
        });
      });
    },
  };
}
