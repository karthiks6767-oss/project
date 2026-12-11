import { icon, starIcon } from './icons.js';
import { applyTheme, isDarkTheme } from './theme.js';
import { escapeHtml, formatCurrencyExact } from './utils.js';

export function renderThemeToggle() {
  const dark = isDarkTheme();
  return `
    <div class="theme-toggle" role="group" aria-label="Color theme">
      <button
        type="button"
        data-set-theme="light"
        aria-pressed="${!dark}"
        title="Switch to Light mode"
        class="theme-toggle-btn ${!dark ? 'active' : ''}"
      >
        ${icon('sun', 'icon-sm')}
        <span class="theme-toggle-label">Light</span>
      </button>
      <button
        type="button"
        data-set-theme="dark"
        aria-pressed="${dark}"
        title="Switch to Dark mode"
        class="theme-toggle-btn ${dark ? 'active' : ''}"
      >
        ${icon('moon', 'icon-sm')}
        <span class="theme-toggle-label">Dark</span>
      </button>
    </div>
  `;
}

export function bindThemeToggles(root = document, onAfterToggle = null) {
  root.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-set-theme');
      applyTheme(target);
      if (typeof onAfterToggle === 'function') {
        onAfterToggle(target);
      }
    });
  });
}

export function renderBrandLogo(variant = 'dark', compact = false) {
  return `
    <div class="brand-logo ${variant === 'light' ? 'brand-light' : 'brand-dark'}">
      <div class="brand-mark">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
          <path d="M8.5 12L11 14.5L15.8 9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      ${
        compact
          ? ''
          : `<div class="min-w-0">
              <p class="brand-title">Veridian Procure</p>
              <p class="brand-subtitle">Vendor &amp; Invoice Suite</p>
            </div>`
      }
    </div>
  `;
}

const STATUS_MAP = {
  Active: { cls: 'badge-emerald', ic: 'check-circle-2' },
  Passed: { cls: 'badge-emerald', ic: 'check-circle-2' },
  Approved: { cls: 'badge-emerald', ic: 'check-circle-2' },
  Paid: { cls: 'badge-emerald', ic: 'check-circle-2' },
  Matched: { cls: 'badge-emerald', ic: 'file-check-2' },
  Delivered: { cls: 'badge-emerald', ic: 'check-circle-2' },
  Accepted: { cls: 'badge-blue', ic: 'check-circle-2' },
  Closed: { cls: 'badge-slate', ic: 'check-circle-2' },
  'In Transit': { cls: 'badge-blue', ic: 'truck' },
  'Picked Up': { cls: 'badge-blue', ic: 'truck' },
  'Out for Delivery': { cls: 'badge-purple', ic: 'truck' },
  Scheduled: { cls: 'badge-purple', ic: 'clock' },
  Processing: { cls: 'badge-blue', ic: 'clock' },
  Submitted: { cls: 'badge-blue', ic: 'clock' },
  Pending: { cls: 'badge-amber', ic: 'clock' },
  'Pending Response': { cls: 'badge-amber', ic: 'clock' },
  'Under Review': { cls: 'badge-amber', ic: 'clock' },
  'Pending GRN': { cls: 'badge-amber', ic: 'clock' },
  Partial: { cls: 'badge-amber', ic: 'alert-triangle' },
  'Variance Detected': { cls: 'badge-amber', ic: 'alert-triangle' },
  Inactive: { cls: 'badge-slate', ic: 'x-circle' },
  Delayed: { cls: 'badge-red', ic: 'alert-triangle' },
  Overdue: { cls: 'badge-red', ic: 'alert-triangle' },
  Rejected: { cls: 'badge-red', ic: 'x-circle' },
  Failed: { cls: 'badge-red', ic: 'x-circle' },
  Suspended: { cls: 'badge-red', ic: 'x-circle' },
  'Low Risk': { cls: 'badge-emerald', ic: 'check-circle-2' },
  'Moderate Risk': { cls: 'badge-amber', ic: 'alert-triangle' },
  'Elevated Risk': { cls: 'badge-red', ic: 'alert-triangle' },
  'Verified On-Time': { cls: 'badge-emerald', ic: 'check-circle-2' },
  'Minor Delay': { cls: 'badge-amber', ic: 'clock' },
  'Quality Escalation': { cls: 'badge-red', ic: 'alert-triangle' },
  'Approved Partner': { cls: 'badge-blue', ic: 'check-circle-2' },
  'Pre-Evaluation Candidate': { cls: 'badge-purple', ic: 'file-check-2' },
};

export function renderStatusBadge(status) {
  const rule = STATUS_MAP[status] || { cls: 'badge-slate', ic: 'clock' };
  return `
    <span class="status-badge ${rule.cls}">
      ${icon(rule.ic, 'icon-sm')}
      <span>${escapeHtml(status)}</span>
    </span>
  `;
}

export function renderStatCard({ title, value, subtitle, iconName, accent = 'blue', navTo = '' }) {
  const tag = navTo ? 'button' : 'div';
  const attrs = navTo ? `type="button" data-nav="${escapeHtml(navTo)}"` : '';
  return `
    <${tag} ${attrs} class="stat-card ${navTo ? 'clickable' : ''}">
      <div class="stat-card-inner">
        <div class="min-w-0">
          <p class="stat-title">${escapeHtml(title)}</p>
          <p class="stat-value">${escapeHtml(value)}</p>
          ${subtitle ? `<p class="stat-sub">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div class="stat-icon accent-${escapeHtml(accent)}">
          ${icon(iconName, 'icon-lg')}
        </div>
      </div>
    </${tag}>
  `;
}

export function renderDataTable({
  tableId = 'main-table',
  data,
  columns,
  searchQuery = '',
  hasSearch = true,
  searchPlaceholder = 'Search records...',
  filterOptions = null,
  activeFilter = 'All',
  rightActionsHtml = '',
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search keywords or active status filter.',
  emptyActionHtml = '',
}) {
  const showToolbar = hasSearch || (filterOptions && filterOptions.length > 0) || rightActionsHtml;

  return `
    <div class="card card-overflow" data-table-id="${escapeHtml(tableId)}">
      ${
        showToolbar
          ? `<div class="table-toolbar lg-flex-row">
              <div class="table-toolbar-left sm-flex-row-start">
                ${
                  hasSearch
                    ? `<div class="search-wrap sm-max-w-xs">
                        <span class="input-icon-left">${icon('search', 'icon-md')}</span>
                        <input
                          type="text"
                          data-table-search="${escapeHtml(tableId)}"
                          value="${escapeHtml(searchQuery)}"
                          placeholder="${escapeHtml(searchPlaceholder)}"
                          class="search-input"
                        />
                      </div>`
                    : ''
                }
                ${
                  filterOptions && filterOptions.length > 0
                    ? `<div class="filter-pills">
                        ${filterOptions
                          .map(
                            (opt) => `
                          <button
                            type="button"
                            data-table-filter="${escapeHtml(tableId)}"
                            data-filter-value="${escapeHtml(opt)}"
                            class="filter-pill ${activeFilter === opt ? 'active' : ''}"
                          >
                            ${escapeHtml(opt)}
                          </button>
                        `
                          )
                          .join('')}
                      </div>`
                    : ''
                }
              </div>
              ${rightActionsHtml ? `<div class="flex items-center gap-2 shrink-0">${rightActionsHtml}</div>` : ''}
            </div>`
          : ''
      }
      ${
        data.length === 0
          ? `<div class="empty-table-box">
              <p class="font-display text-base font-semibold text-slate-900">${escapeHtml(emptyTitle)}</p>
              <p class="mt-1 text-sm text-slate-500" style="max-width:28rem;">${escapeHtml(emptyDescription)}</p>
              ${emptyActionHtml ? `<div class="mt-4">${emptyActionHtml}</div>` : ''}
            </div>`
          : `<div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    ${columns
                      .map(
                        (col) =>
                          `<th class="${col.align === 'right' ? 'text-right' : 'text-left'}">${escapeHtml(col.header)}</th>`
                      )
                      .join('')}
                  </tr>
                </thead>
                <tbody>
                  ${data
                    .map(
                      (row) => `
                    <tr>
                      ${columns
                        .map(
                          (col) =>
                            `<td class="${col.align === 'right' ? 'text-right tabular-nums' : ''}">${col.render(row)}</td>`
                        )
                        .join('')}
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;
}

export function renderThreeWayMatchCard(invoice) {
  const poVsInvoiceDelta = invoice.billedAmount - invoice.poAmount;
  const grnVsInvoiceDelta = invoice.grnId ? invoice.billedAmount - invoice.grnAmount : 0;

  return `
    <div class="match-card">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-default);">
        <div>
          <p class="text-xs font-semibold text-slate-900">3-Way Match Verification</p>
          <p class="text-xs text-slate-500">
            PO ${escapeHtml(invoice.poId)} · ${invoice.grnId ? `GRN ${escapeHtml(invoice.grnId)}` : 'Awaiting GRN'} · Invoice ${escapeHtml(invoice.invoiceNumber)}
          </p>
        </div>
        ${renderStatusBadge(invoice.matchStatus)}
      </div>

      <div class="mt-4 grid grid-cols-1 sm-grid-3 gap-3">
        <div class="match-box">
          <p class="text-xs font-medium text-slate-500">1. Purchase Order Value</p>
          <p class="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            ${formatCurrencyExact(invoice.poAmount)}
          </p>
          <p class="mt-1 text-xs text-slate-500">Contracted PO baseline</p>
        </div>
        <div class="match-box">
          <p class="text-xs font-medium text-slate-500">2. Goods Receipt Accepted</p>
          <p class="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            ${invoice.grnId ? formatCurrencyExact(invoice.grnAmount) : 'Pending'}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            ${invoice.grnId ? `Verified via ${escapeHtml(invoice.grnId)}` : 'Inspection not logged yet'}
          </p>
        </div>
        <div class="match-box">
          <p class="text-xs font-medium text-slate-500">3. Invoice Billed Total</p>
          <p class="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            ${formatCurrencyExact(invoice.billedAmount)}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            PO variance:
            <span class="font-mono font-medium tabular-nums ${poVsInvoiceDelta === 0 ? 'text-emerald-700' : 'text-red-600'}">
              ${poVsInvoiceDelta >= 0 ? '+' : ''}${formatCurrencyExact(poVsInvoiceDelta)}
            </span>
          </p>
        </div>
      </div>

      ${
        invoice.grnId && grnVsInvoiceDelta !== 0
          ? `<p class="mt-3 text-xs font-medium text-amber-800">
              Variance Alert: Billed amount differs from Goods Receipt accepted value by
              <span class="font-mono tabular-nums">${formatCurrencyExact(Math.abs(grnVsInvoiceDelta))}</span>.
            </p>`
          : ''
      }
    </div>
  `;
}

export function renderStarDisplay(rating, size = 'sm', showNumeric = true) {
  const rounded = Math.round(Number(rating || 0));
  const cls = size === 'md' ? 'icon-lg' : 'icon-sm';
  return `
    <div class="star-row">
      <div class="star-icons" aria-label="${Number(rating || 0).toFixed(1)} out of 5 stars">
        ${[1, 2, 3, 4, 5].map((star) => starIcon(star <= rounded, cls)).join('')}
      </div>
      ${
        showNumeric
          ? `<span class="font-mono text-xs font-semibold text-slate-700 tabular-nums">${Number(rating || 0).toFixed(1)}</span>`
          : ''
      }
    </div>
  `;
}

export function renderStarPicker(fieldKey, label, value) {
  return `
    <div class="star-picker-row" data-star-picker="${escapeHtml(fieldKey)}">
      <span class="text-xs font-semibold text-slate-700">${escapeHtml(label)}</span>
      <div class="flex items-center gap-1">
        ${[1, 2, 3, 4, 5]
          .map(
            (star) => `
          <button
            type="button"
            class="star-btn"
            data-star-field="${escapeHtml(fieldKey)}"
            data-star-value="${star}"
            aria-label="Rate ${escapeHtml(label)} ${star} out of 5"
          >
            ${starIcon(star <= value, 'icon-lg')}
          </button>
        `
          )
          .join('')}
        <span class="ml-2 font-mono text-xs font-semibold text-slate-700 tabular-nums" style="width:2rem;text-align:right;" data-star-display="${escapeHtml(fieldKey)}">
          ${value}/5
        </span>
      </div>
    </div>
  `;
}

let activeEscHandler = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

export function openModal({ title, subtitle = '', size = 'lg', bodyHtml, onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const sizeClass = size === 'md' ? 'modal-md' : size === 'xl' ? 'modal-xl' : 'modal-lg';

  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" id="active-modal-backdrop">
      <div class="modal-card ${sizeClass}">
        <div class="modal-header">
          <div class="min-w-0">
            <h2 class="modal-title">${escapeHtml(title)}</h2>
            ${subtitle ? `<p class="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
          </div>
          <button type="button" class="btn-icon close" id="modal-close-btn" aria-label="Close modal">
            ${icon('x', 'icon-lg')}
          </button>
        </div>
        <div class="modal-body" id="modal-body-slot">${bodyHtml}</div>
      </div>
    </div>
  `;

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('active-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'active-modal-backdrop') closeModal();
  });

  if (activeEscHandler) window.removeEventListener('keydown', activeEscHandler);
  activeEscHandler = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', activeEscHandler);

  if (typeof onMount === 'function') {
    onMount(document.getElementById('modal-body-slot'));
  }
}

export function openConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
}) {
  openModal({
    title,
    size: 'md',
    bodyHtml: `
      <div class="flex items-start gap-3">
        <div class="stat-icon ${tone === 'danger' ? 'accent-red' : 'accent-blue'}">
          ${icon('alert-triangle', 'icon-lg')}
        </div>
        <p class="text-sm leading-relaxed text-slate-600">${escapeHtml(message)}</p>
      </div>
      <div class="mt-6 flex items-center justify-end gap-3">
        <button type="button" id="confirm-cancel-btn" class="btn btn-md btn-outline">Cancel</button>
        <button type="button" id="confirm-ok-btn" class="btn btn-md ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}">
          ${escapeHtml(confirmLabel)}
        </button>
      </div>
    `,
    onMount: (slot) => {
      slot.querySelector('#confirm-cancel-btn')?.addEventListener('click', closeModal);
      slot.querySelector('#confirm-ok-btn')?.addEventListener('click', () => {
        closeModal();
        onConfirm();
      });
    },
  });
}

export function renderToasts(toasts, onDismiss) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  if (!toasts || toasts.length === 0) {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = toasts
    .map((toast) => {
      const icName =
        toast.type === 'success' ? 'check-circle-2' : toast.type === 'error' ? 'x-circle' : 'info';
      const colorCls =
        toast.type === 'success'
          ? 'text-emerald-600'
          : toast.type === 'error'
            ? 'text-red-600'
            : 'text-blue-600';

      return `
        <div class="toast-item">
          <span class="${colorCls}" style="margin-top:0.125rem;flex-shrink:0;">
            ${icon(icName, 'icon-lg')}
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-slate-900">${escapeHtml(toast.title)}</p>
            ${toast.description ? `<p class="mt-0.5 text-xs leading-relaxed text-slate-600">${escapeHtml(toast.description)}</p>` : ''}
          </div>
          <button
            type="button"
            class="btn-icon close"
            data-dismiss-toast="${escapeHtml(toast.id)}"
            aria-label="Dismiss notification"
          >
            ${icon('x', 'icon-md')}
          </button>
        </div>
      `;
    })
    .join('');

  root.querySelectorAll('[data-dismiss-toast]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onDismiss(btn.getAttribute('data-dismiss-toast'));
    });
  });
}
