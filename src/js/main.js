import '@fortawesome/fontawesome-free/css/all.min.css';
import { renderToasts } from './components.js';
import { renderDashboardShell } from './layout.js';
import { renderLoginPage, renderUnauthorizedPage } from './pages/auth.js';
import {
  renderBuyerOverviewPage,
  renderDeliveryTrackingPage,
  renderGoodsReceiptPage,
  renderInvoiceManagementPage,
  renderPaymentManagementPage,
  renderPurchaseOrderManagementPage,
  renderReportsAnalyticsPage,
  renderVendorManagementPage,
  renderVendorPerformancePage,
} from './pages/buyer.js';
import {
  renderVendorComparisonPage,
  renderVendorDeliveryUpdatesPage,
  renderVendorInvoiceHistoryPage,
  renderVendorInvoiceSubmissionPage,
  renderVendorOrderResponsePage,
  renderVendorOverviewPage,
  renderVendorPaymentTrackingPage,
  renderVendorPerformanceOverviewPage,
  renderVendorProfilePage,
  renderVendorPurchaseOrdersPage,
} from './pages/vendor.js';
import { store } from './store.js';
import { initTheme } from './theme.js';

initTheme();

const ROUTES = {
  '/buyer/overview': {
    role: 'buyer',
    permission: 'buyer:overview:view',
    render: renderBuyerOverviewPage,
  },
  '/buyer/vendors': {
    role: 'buyer',
    permission: 'buyer:vendors:manage',
    render: renderVendorManagementPage,
  },
  '/buyer/purchase-orders': {
    role: 'buyer',
    permission: 'buyer:po:create',
    render: renderPurchaseOrderManagementPage,
  },
  '/buyer/deliveries': {
    role: 'buyer',
    permission: 'buyer:deliveries:view',
    render: renderDeliveryTrackingPage,
  },
  '/buyer/goods-receipt': {
    role: 'buyer',
    permission: 'buyer:grn:inspect',
    render: renderGoodsReceiptPage,
  },
  '/buyer/performance': {
    role: 'buyer',
    permission: 'buyer:performance:view',
    render: renderVendorPerformancePage,
  },
  '/buyer/vendor-comparison': {
    role: 'buyer',
    permission: 'buyer:performance:view',
    render: renderVendorComparisonPage,
  },
  '/buyer/invoices': {
    role: 'buyer',
    permission: 'buyer:invoices:review',
    render: renderInvoiceManagementPage,
  },
  '/buyer/payments': {
    role: 'buyer',
    permission: 'buyer:payments:release',
    render: renderPaymentManagementPage,
  },
  '/buyer/analytics': {
    role: 'buyer',
    permission: 'buyer:analytics:view',
    render: renderReportsAnalyticsPage,
  },
  '/vendor/overview': {
    role: 'vendor',
    permission: 'vendor:overview:view',
    render: renderVendorOverviewPage,
  },
  '/vendor/profile': {
    role: 'vendor',
    permission: 'vendor:profile:edit',
    render: renderVendorProfilePage,
  },
  '/vendor/purchase-orders': {
    role: 'vendor',
    permission: 'vendor:po:view',
    render: renderVendorPurchaseOrdersPage,
  },
  '/vendor/order-response': {
    role: 'vendor',
    permission: 'vendor:po:respond',
    render: renderVendorOrderResponsePage,
  },
  '/vendor/deliveries': {
    role: 'vendor',
    permission: 'vendor:deliveries:update',
    render: renderVendorDeliveryUpdatesPage,
  },
  '/vendor/invoice-submit': {
    role: 'vendor',
    permission: 'vendor:invoices:submit',
    render: renderVendorInvoiceSubmissionPage,
  },
  '/vendor/invoices': {
    role: 'vendor',
    permission: 'vendor:invoices:view',
    render: renderVendorInvoiceHistoryPage,
  },
  '/vendor/payments': {
    role: 'vendor',
    permission: 'vendor:payments:view',
    render: renderVendorPaymentTrackingPage,
  },
  '/vendor/performance': {
    role: 'vendor',
    permission: 'vendor:performance:view',
    render: renderVendorPerformanceOverviewPage,
  },
  '/vendor/comparison': {
    role: 'vendor',
    permission: 'vendor:performance:view',
    render: renderVendorComparisonPage,
  },
};

let currentRouteState = null;

function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
}

function captureFocusState() {
  const active = document.activeElement;
  if (!active || !(active instanceof HTMLElement)) return null;
  if (!active.closest('#app')) return null;

  const isTextLike =
    active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;
  const descriptor = {
    id: active.id || null,
    tableSearch: active.getAttribute('data-table-search'),
    name: active.getAttribute('name'),
    selectionStart: isTextLike && typeof active.selectionStart === 'number' ? active.selectionStart : null,
    selectionEnd: isTextLike && typeof active.selectionEnd === 'number' ? active.selectionEnd : null,
  };
  if (!descriptor.id && !descriptor.tableSearch && !descriptor.name) return null;
  return descriptor;
}

function restoreFocusState(descriptor) {
  if (!descriptor) return;
  let target = null;
  if (descriptor.id) {
    target = document.getElementById(descriptor.id);
  } else if (descriptor.tableSearch) {
    target = document.querySelector(`[data-table-search="${CSS.escape(descriptor.tableSearch)}"]`);
  } else if (descriptor.name) {
    target = document.querySelector(`#app [name="${CSS.escape(descriptor.name)}"]`);
  }
  if (!target || !(target instanceof HTMLElement)) return;
  target.focus({ preventScroll: true });
  if (
    (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
    descriptor.selectionStart !== null &&
    descriptor.selectionEnd !== null
  ) {
    try {
      target.setSelectionRange(descriptor.selectionStart, descriptor.selectionEnd);
    } catch {
      // Ignore input types that don't support setSelectionRange
    }
  }
}

export function navigate(to, options = {}) {
  const target = normalizePath(to);
  const nextState = options.state ?? null;
  currentRouteState = nextState;

  if (options.replace) {
    window.history.replaceState(nextState, '', target);
  } else if (normalizePath(window.location.pathname) !== target) {
    window.history.pushState(nextState, '', target);
  }
  renderApp();
}

function getRootRedirectPath() {
  if (!store.isAuthenticated() || !store.user) return '/login';
  return store.user.role === 'vendor' ? '/vendor/overview' : '/buyer/overview';
}

let renderScheduled = false;

function scheduleRender() {
  if (renderScheduled) return;
  renderScheduled = true;
  queueMicrotask(() => {
    if (!renderScheduled) return;
    renderScheduled = false;
    renderApp();
  });
}

function renderApp() {
  renderScheduled = false;
  const path = normalizePath(window.location.pathname);
  const focusState = captureFocusState();

  if (path === '/' || path === '') {
    navigate(getRootRedirectPath(), { replace: true });
    return;
  }

  if (path === '/buyer') {
    navigate('/buyer/overview', { replace: true });
    return;
  }

  if (path === '/vendor') {
    navigate('/vendor/overview', { replace: true });
    return;
  }

  if (path === '/login') {
    if (store.isAuthenticated() && store.user) {
      navigate(getRootRedirectPath(), { replace: true });
      return;
    }
    renderLoginPage(currentRouteState || window.history.state, navigate);
    restoreFocusState(focusState);
    return;
  }

  if (path === '/unauthorized') {
    if (!store.isAuthenticated() || !store.user) {
      navigate('/login', { replace: true });
      return;
    }
    renderUnauthorizedPage(currentRouteState || window.history.state || {}, navigate);
    return;
  }

  const route = ROUTES[path];
  if (!route) {
    navigate(getRootRedirectPath(), { replace: true });
    return;
  }

  if (!store.isAuthenticated() || !store.user) {
    navigate('/login', {
      replace: true,
      state: { from: path, authRequired: true },
    });
    return;
  }

  if (store.user.role !== route.role || !store.hasPermission(route.permission)) {
    renderUnauthorizedPage({ requiredRole: route.role, attemptedPath: path }, navigate);
    return;
  }

  const page = route.render({
    navigate,
    rerender: () => renderApp(),
  });

  renderDashboardShell({
    role: route.role,
    currentPath: path,
    pageHtml: page?.html || '',
    navigate,
    bindPage: page?.bind,
    onThemeChange: () => renderApp(),
  });

  restoreFocusState(focusState);
}

let lastSnapshot = store.snapshot;
let lastUser = store.user;
let lastComparisonProfiles = store.comparisonProfiles;
let lastMobileMenuOpen = store.mobileMenuOpen;

function syncToasts() {
  renderToasts(store.toasts, (id) => store.dismissToast(id));
}

store.subscribe(() => {
  syncToasts();

  const shouldRenderApp =
    store.snapshot !== lastSnapshot ||
    store.user !== lastUser ||
    store.comparisonProfiles !== lastComparisonProfiles ||
    store.mobileMenuOpen !== lastMobileMenuOpen;

  lastSnapshot = store.snapshot;
  lastUser = store.user;
  lastComparisonProfiles = store.comparisonProfiles;
  lastMobileMenuOpen = store.mobileMenuOpen;

  if (shouldRenderApp) {
    scheduleRender();
  }
});

window.addEventListener('popstate', (e) => {
  currentRouteState = e.state ?? null;
  renderApp();
});

syncToasts();
renderApp();
