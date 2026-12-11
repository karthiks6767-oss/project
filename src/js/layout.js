import { bindThemeToggles, renderBrandLogo, renderThemeToggle } from './components.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { escapeHtml } from './utils.js';

export const BUYER_NAV = [
  { label: 'Dashboard Overview', to: '/buyer/overview', ic: 'layout-dashboard' },
  { label: 'Vendor Management', to: '/buyer/vendors', ic: 'building-2' },
  { label: 'Purchase Orders', to: '/buyer/purchase-orders', ic: 'shopping-cart' },
  { label: 'Delivery Tracking', to: '/buyer/deliveries', ic: 'truck' },
  { label: 'Goods Receipt & QA', to: '/buyer/goods-receipt', ic: 'clipboard-check' },
  { label: 'Vendor Performance', to: '/buyer/performance', ic: 'award' },
  { label: 'Vendor Comparison', to: '/buyer/vendor-comparison', ic: 'scale' },
  { label: 'Invoice Management', to: '/buyer/invoices', ic: 'file-text' },
  { label: 'Payment Management', to: '/buyer/payments', ic: 'credit-card' },
  { label: 'Reports & Analytics', to: '/buyer/analytics', ic: 'bar-chart-3' },
];

export const VENDOR_NAV = [
  { label: 'Dashboard Overview', to: '/vendor/overview', ic: 'layout-dashboard' },
  { label: 'My Profile', to: '/vendor/profile', ic: 'user-circle-2' },
  { label: 'Purchase Orders', to: '/vendor/purchase-orders', ic: 'shopping-cart' },
  { label: 'Order Response', to: '/vendor/order-response', ic: 'message-square-code' },
  { label: 'Delivery Updates', to: '/vendor/deliveries', ic: 'package-check' },
  { label: 'Invoice Submission', to: '/vendor/invoice-submit', ic: 'file-plus-2' },
  { label: 'Invoice History', to: '/vendor/invoices', ic: 'history' },
  { label: 'Payment Tracking', to: '/vendor/payments', ic: 'credit-card' },
  { label: 'Performance Overview', to: '/vendor/performance', ic: 'file-spreadsheet' },
  { label: 'Vendor Comparison', to: '/vendor/comparison', ic: 'scale' },
];

function renderSidebarHtml(role, currentPath, isMobile = false) {
  const navItems = role === 'buyer' ? BUYER_NAV : VENDOR_NAV;
  const { user, snapshot } = store;
  const vendors = snapshot.vendors || [];

  return `
    <div class="sidebar">
      <div class="sidebar-top">
        ${renderBrandLogo('light')}
        ${
          isMobile
            ? `<button type="button" id="mobile-menu-close" class="btn-icon close lg-hidden" style="color:var(--slate-400);" aria-label="Close navigation menu">
                ${icon('x', 'icon-lg')}
              </button>`
            : ''
        }
      </div>

      <div class="sidebar-section-label">
        <p>${role === 'buyer' ? 'Buyer Procurement Portal' : 'Vendor Partner Portal'}</p>
      </div>

      <nav class="sidebar-nav" aria-label="Primary Sidebar">
        ${navItems
          .map((item) => {
            const isActive = currentPath === item.to;
            return `
            <a
              href="${escapeHtml(item.to)}"
              data-nav="${escapeHtml(item.to)}"
              class="nav-link ${isActive ? 'active' : ''}"
            >
              ${icon(item.ic, 'icon-md')}
              <span class="truncate">${escapeHtml(item.label)}</span>
            </a>
          `;
          })
          .join('')}
      </nav>

      <div class="sidebar-footer">
        ${
          role === 'vendor' && vendors.length > 1
            ? `<div style="padding-bottom:0.25rem;">
                <label for="active-vendor-select-${isMobile ? 'm' : 'd'}" class="block text-[11px] font-medium text-slate-400" style="padding:0 0.25rem 0.25rem;">
                  Active Vendor Account
                </label>
                <select
                  id="active-vendor-select-${isMobile ? 'm' : 'd'}"
                  data-vendor-switcher="true"
                  class="sidebar-select"
                >
                  ${vendors
                    .map(
                      (v) => `
                    <option value="${escapeHtml(v.id)}" ${(user?.vendorId || vendors[0]?.id) === v.id ? 'selected' : ''}>
                      ${escapeHtml(v.id)} · ${escapeHtml(v.name)}
                    </option>
                  `
                    )
                    .join('')}
                </select>
              </div>`
            : ''
        }
        <button type="button" data-action="switch-role" class="sidebar-btn-switch">
          ${icon('arrow-left-right', 'icon-sm')}
          <span>Switch to ${role === 'buyer' ? 'Vendor' : 'Buyer'} View</span>
        </button>
        <button type="button" data-action="logout" class="sidebar-btn-logout">
          ${icon('log-out', 'icon-sm')}
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  `;
}

export function renderDashboardShell({
  role,
  currentPath,
  pageHtml,
  navigate,
  bindPage,
  onThemeChange,
}) {
  const navItems = role === 'buyer' ? BUYER_NAV : VENDOR_NAV;
  const activeItem = navItems.find((item) => currentPath === item.to) || navItems[0];
  const { user, mobileMenuOpen } = store;

  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar-desktop">
        <div class="sidebar-sticky">
          ${renderSidebarHtml(role, currentPath, false)}
        </div>
      </aside>

      ${
        mobileMenuOpen
          ? `<div class="drawer-backdrop lg-hidden" id="mobile-drawer">
              <div class="drawer-overlay" id="mobile-drawer-overlay"></div>
              <aside class="drawer-panel">
                ${renderSidebarHtml(role, currentPath, true)}
              </aside>
            </div>`
          : ''
      }

      <div class="main-shell">
        <header class="top-header">
          <div class="header-left">
            <button type="button" id="mobile-menu-open" class="menu-btn" aria-label="Open navigation menu">
              ${icon('menu', 'icon-lg')}
            </button>
            <div class="min-w-0">
              <div class="breadcrumbs">
                <span>${role === 'buyer' ? 'Buyer Portal' : 'Vendor Portal'}</span>
                <span aria-hidden="true">/</span>
                <span class="breadcrumbs-active truncate">${escapeHtml(activeItem.label)}</span>
              </div>
              <h1 class="page-title truncate">${escapeHtml(activeItem.label)}</h1>
            </div>
          </div>

          <div class="header-actions">
            ${renderThemeToggle()}
            <div class="user-pill">
              <img
                src="${escapeHtml(user?.avatar || '')}"
                alt="${escapeHtml(user?.name || 'User portrait')}"
                referrerpolicy="no-referrer"
                class="user-avatar"
              />
              <div class="user-meta">
                <p class="text-xs font-semibold text-slate-900 whitespace-nowrap">${escapeHtml(user?.name || '')}</p>
                <p class="text-[11px] text-slate-500 whitespace-nowrap">${escapeHtml(user?.organization || '')}</p>
              </div>
            </div>
          </div>
        </header>

        <main class="main-content">
          <div class="main-container" id="page-root">
            ${pageHtml}
          </div>
        </main>
      </div>
    </div>
  `;

  app.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.getAttribute('data-nav');
      store.mobileMenuOpen = false;
      if (target) navigate(target);
    });
  });

  app.querySelectorAll('[data-vendor-switcher]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      store.selectVendorWorkspace(e.target.value);
    });
  });

  app.querySelectorAll('[data-action="switch-role"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextRole = role === 'buyer' ? 'vendor' : 'buyer';
      store.mobileMenuOpen = false;
      store.switchDemoRole(nextRole);
      navigate(nextRole === 'buyer' ? '/buyer/overview' : '/vendor/overview');
    });
  });

  app.querySelectorAll('[data-action="logout"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mobileMenuOpen = false;
      store.logout();
      navigate('/login');
    });
  });

  document.getElementById('mobile-menu-open')?.addEventListener('click', () => {
    store.mobileMenuOpen = true;
    store.notify();
  });

  document.getElementById('mobile-menu-close')?.addEventListener('click', () => {
    store.mobileMenuOpen = false;
    store.notify();
  });

  document.getElementById('mobile-drawer-overlay')?.addEventListener('click', () => {
    store.mobileMenuOpen = false;
    store.notify();
  });

  bindThemeToggles(app, onThemeChange);

  const pageRoot = document.getElementById('page-root');
  if (pageRoot && typeof bindPage === 'function') {
    bindPage(pageRoot);
  }
}
