import { bindThemeToggles, closeModal, openModal, renderBrandLogo, renderThemeToggle } from '../components.js';
import { DEMO_CREDENTIALS, MEDIA_ASSETS, VENDOR_DEMO_ACCOUNTS } from '../data.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { escapeHtml } from '../utils.js';

let loginState = {
  role: 'buyer',
  email: DEMO_CREDENTIALS.buyer.email,
  password: DEMO_CREDENTIALS.buyer.password,
  showPassword: false,
  rememberMe: true,
  error: '',
  imageFailed: false,
  initializedForState: null,
};

export function renderLoginPage(routeState, navigate) {
  const stateKey = routeState?.from || '';
  if (loginState.initializedForState !== stateKey) {
    const initialRole = stateKey.startsWith('/vendor') ? 'vendor' : 'buyer';
    loginState = {
      ...loginState,
      role: initialRole,
      email: DEMO_CREDENTIALS[initialRole].email,
      password: DEMO_CREDENTIALS[initialRole].password,
      error: '',
      initializedForState: stateKey,
    };
  }

  const app = document.getElementById('app');
  if (!app) return;

  const { role, email, password, showPassword, rememberMe, error, imageFailed } = loginState;

  app.innerHTML = `
    <div class="login-shell">
      <!-- Left Enterprise Visual Panel -->
      <div class="login-visual">
        <div class="login-visual-header">
          ${renderBrandLogo('light')}
          <span class="text-xs font-medium text-slate-400">Procurement &amp; AP Control Plane</span>
        </div>

        <div class="login-visual-body">
          <div class="space-y-3">
            <h1 class="login-visual-title">
              Vendor Performance and Invoice Management System
            </h1>
            <p class="login-visual-desc">
              Unify purchase order orchestration, delivery verification, quality inspection, and automated 3-way invoice matching across your supplier network.
            </p>
          </div>

          <div class="login-hero-frame">
            ${
              !imageFailed
                ? `<img
                    id="login-hero-img"
                    src="${escapeHtml(MEDIA_ASSETS.loginIllustration)}"
                    alt="Enterprise supply chain hub and vendor analytics platform"
                    referrerpolicy="no-referrer"
                    class="login-hero-img"
                  />`
                : `<div class="login-hero-fallback">
                    <span class="text-blue-400">${icon('shield-check', 'icon-3xl')}</span>
                    <p class="mt-3 font-display text-lg font-semibold text-white">
                      End-to-End Procurement Visibility
                    </p>
                    <p class="mt-1 text-sm text-slate-300">
                      PO Issuance · Goods Receipt QA · 3-Way Invoice Matching
                    </p>
                  </div>`
            }
          </div>

          <div class="login-metrics-grid">
            <div class="login-metric-box">
              <p class="login-metric-value text-white tabular-nums">99.2%</p>
              <p class="login-metric-label">3-Way Match Accuracy</p>
            </div>
            <div class="login-metric-box">
              <p class="login-metric-value text-blue-400 tabular-nums">RBAC</p>
              <p class="login-metric-label">Role-Protected Portals</p>
            </div>
            <div class="login-metric-box">
              <p class="login-metric-value text-purple-400 tabular-nums">Real-Time</p>
              <p class="login-metric-label">Supplier SLA Scoring</p>
            </div>
          </div>
        </div>

        <div class="login-visual-footer">
          <span>Veridian Global Procurement Suite</span>
          <span>SOC 2 Type II · Role-Authorized Access</span>
        </div>
      </div>

      <!-- Right Authentication Form -->
      <div class="login-form-panel">
        <div class="login-theme-corner">
          ${renderThemeToggle()}
        </div>
        <div class="login-form-box">
          <div class="login-mobile-brand">
            ${renderBrandLogo('dark')}
          </div>

          <div>
            <h2 class="login-heading">Sign in to your workspace</h2>
            <p class="login-subheading">
              Select your portal role and authenticate with authorized credentials.
            </p>
          </div>

          ${
            routeState?.authRequired && routeState?.from
              ? `<div class="alert alert-amber">
                  <span style="margin-top:0.125rem;flex-shrink:0;">${icon('alert-circle', 'icon-md')}</span>
                  <span>
                    Protected page (<span class="font-mono">${escapeHtml(routeState.from)}</span>). Please sign in with an authorized account to continue.
                  </span>
                </div>`
              : ''
          }

          <!-- Role Selection -->
          <div>
            <label class="field-label mb-2">Portal Authorization Role</label>
            <div class="role-grid">
              <button
                type="button"
                data-role-btn="buyer"
                class="role-card ${role === 'buyer' ? 'active-buyer' : ''}"
              >
                <div class="role-card-icon">${icon('building-2', 'icon-md')}</div>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-slate-900">Buyer</p>
                  <p class="text-xs text-slate-500 truncate">Procurement &amp; AP</p>
                </div>
              </button>

              <button
                type="button"
                data-role-btn="vendor"
                class="role-card ${role === 'vendor' ? 'active-vendor' : ''}"
              >
                <div class="role-card-icon">${icon('store', 'icon-md')}</div>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-slate-900">Vendor</p>
                  <p class="text-xs text-slate-500 truncate">Supplier Partner</p>
                </div>
              </button>
            </div>
          </div>

          <form id="login-form" class="space-y-4">
            ${
              error
                ? `<div role="alert" class="alert alert-red font-medium">
                    <span style="margin-top:0.125rem;flex-shrink:0;">${icon('alert-circle', 'icon-md')}</span>
                    <span>${escapeHtml(error)}</span>
                  </div>`
                : ''
            }

            <div>
              <label for="login-email" class="field-label">Corporate Email</label>
              <div class="input-icon-wrap">
                <span class="input-icon-left">${icon('mail', 'icon-md')}</span>
                <input
                  id="login-email"
                  type="email"
                  value="${escapeHtml(email)}"
                  placeholder="name@company.com"
                  class="input input-with-icon"
                  style="padding-top:0.625rem;padding-bottom:0.625rem;"
                  required
                />
              </div>
            </div>

            <div>
              <label for="login-password" class="field-label">Password</label>
              <div class="input-icon-wrap">
                <span class="input-icon-left">${icon('lock', 'icon-md')}</span>
                <input
                  id="login-password"
                  type="${showPassword ? 'text' : 'password'}"
                  value="${escapeHtml(password)}"
                  placeholder="Enter your password"
                  class="input input-with-icon input-with-right-icon"
                  style="padding-top:0.625rem;padding-bottom:0.625rem;"
                  required
                />
                <button
                  type="button"
                  id="toggle-password-btn"
                  aria-label="${showPassword ? 'Hide password' : 'Show password'}"
                  class="input-icon-right"
                >
                  ${icon(showPassword ? 'eye-off' : 'eye', 'icon-md')}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between pt-1">
              <label class="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  id="login-remember"
                  type="checkbox"
                  ${rememberMe ? 'checked' : ''}
                  style="width:1rem;height:1rem;"
                />
                <span>Remember me on this device</span>
              </label>

              <button type="button" id="forgot-password-btn" class="btn-link-blue">
                Forgot password?
              </button>
            </div>

            <button type="submit" class="btn btn-lg btn-gradient btn-full">
              <span>Authorize &amp; Sign In (${role === 'buyer' ? 'Buyer' : 'Vendor'})</span>
              ${icon('arrow-right', 'icon-md')}
            </button>

            ${
              role === 'vendor'
                ? `<button type="button" id="open-vendor-register-btn" class="btn btn-sm btn-purple-soft btn-full" style="padding-top:0.5rem;padding-bottom:0.5rem;">
                    ${icon('store', 'icon-sm')}
                    <span>New Supplier? Register Vendor Account</span>
                  </button>`
                : ''
            }
          </form>

          <!-- Authorized Demo Credentials Card -->
          <div class="demo-box">
            <div class="flex items-center justify-between">
              <p class="text-xs font-semibold text-slate-800">Authorized Demo Accounts</p>
              <span class="text-[11px] font-medium text-slate-500">
                1 Buyer · ${VENDOR_DEMO_ACCOUNTS.length} Vendors
              </span>
            </div>

            <div class="space-y-2">
              <button
                type="button"
                data-demo-role="buyer"
                data-demo-email="${escapeHtml(DEMO_CREDENTIALS.buyer.email)}"
                data-demo-password="${escapeHtml(DEMO_CREDENTIALS.buyer.password)}"
                class="demo-account-btn buyer-hover ${
                  role === 'buyer' && email === DEMO_CREDENTIALS.buyer.email ? 'selected-buyer' : ''
                }"
              >
                <div>
                  <p class="font-semibold text-slate-900">Buyer Portal</p>
                  <p class="font-mono text-[11px] text-slate-500">${escapeHtml(DEMO_CREDENTIALS.buyer.email)}</p>
                </div>
                <span class="font-mono text-[11px] font-medium text-blue-600">
                  ${escapeHtml(DEMO_CREDENTIALS.buyer.password)}
                </span>
              </button>

              <div class="pt-1">
                <p class="mb-1.5 text-[11px] font-semibold text-slate-500" style="text-transform:uppercase;letter-spacing:0.04em;">
                  Vendor Portal Accounts
                </p>
                <div class="demo-vendor-list">
                  ${VENDOR_DEMO_ACCOUNTS.map((v) => {
                    const isSelected = role === 'vendor' && email === v.email;
                    return `
                      <button
                        type="button"
                        data-demo-role="vendor"
                        data-demo-email="${escapeHtml(v.email)}"
                        data-demo-password="${escapeHtml(v.password)}"
                        class="demo-account-btn vendor-hover ${isSelected ? 'selected-vendor' : ''}"
                      >
                        <div class="min-w-0">
                          <p class="truncate font-semibold text-slate-900">
                            ${escapeHtml(v.organization)}
                            <span class="font-mono text-[10px] font-normal text-slate-400">(${escapeHtml(v.vendorId)})</span>
                          </p>
                          <p class="truncate font-mono text-[11px] text-slate-500">${escapeHtml(v.email)}</p>
                        </div>
                        <span class="shrink-0 font-mono text-[11px] font-medium text-purple-600">
                          ${escapeHtml(v.password)}
                        </span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  bindThemeToggles(app, () => renderLoginPage(routeState, navigate));

  document.getElementById('login-hero-img')?.addEventListener('error', () => {
    loginState.imageFailed = true;
    renderLoginPage(routeState, navigate);
  });

  app.querySelectorAll('[data-role-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextRole = btn.getAttribute('data-role-btn');
      loginState.role = nextRole;
      loginState.email = DEMO_CREDENTIALS[nextRole].email;
      loginState.password = DEMO_CREDENTIALS[nextRole].password;
      loginState.error = '';
      renderLoginPage(routeState, navigate);
    });
  });

  app.querySelectorAll('[data-demo-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      loginState.role = btn.getAttribute('data-demo-role');
      loginState.email = btn.getAttribute('data-demo-email');
      loginState.password = btn.getAttribute('data-demo-password');
      loginState.error = '';
      renderLoginPage(routeState, navigate);
    });
  });

  document.getElementById('login-email')?.addEventListener('input', (e) => {
    loginState.email = e.target.value;
  });

  document.getElementById('login-password')?.addEventListener('input', (e) => {
    loginState.password = e.target.value;
  });

  document.getElementById('login-remember')?.addEventListener('change', (e) => {
    loginState.rememberMe = e.target.checked;
  });

  document.getElementById('toggle-password-btn')?.addEventListener('click', () => {
    loginState.showPassword = !loginState.showPassword;
    renderLoginPage(routeState, navigate);
  });

  document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    loginState.error = '';

    if (!loginState.email.trim() || !loginState.email.includes('@')) {
      loginState.error = 'Please enter a valid corporate email address.';
      renderLoginPage(routeState, navigate);
      return;
    }
    if (loginState.password.trim().length < 6) {
      loginState.error = 'Password must be at least 6 characters.';
      renderLoginPage(routeState, navigate);
      return;
    }

    const result = store.login(
      loginState.role,
      loginState.email,
      loginState.password,
      loginState.rememberMe
    );
    if (!result.success) {
      loginState.error = result.error;
      renderLoginPage(routeState, navigate);
      return;
    }

    const targetDefault = loginState.role === 'buyer' ? '/buyer/overview' : '/vendor/overview';
    const canRestorePath =
      routeState?.from &&
      ((loginState.role === 'buyer' && routeState.from.startsWith('/buyer')) ||
        (loginState.role === 'vendor' && routeState.from.startsWith('/vendor')));

    navigate(canRestorePath ? routeState.from : targetDefault, { replace: true });
  });

  document.getElementById('forgot-password-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Reset Workspace Password',
      subtitle: 'Enter your corporate email to receive a password reset link.',
      size: 'md',
      bodyHtml: `
        <form id="forgot-form" class="space-y-4">
          <div>
            <label for="reset-email" class="field-label">Account Email</label>
            <input id="reset-email" type="email" value="${escapeHtml(loginState.email)}" placeholder="name@company.com" class="input" required />
          </div>
          <div class="flex justify-end gap-3 pt-2">
            <button type="button" id="forgot-cancel" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-primary">Send Reset Link</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#forgot-cancel')?.addEventListener('click', closeModal);
        slot.querySelector('#forgot-form')?.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const val = slot.querySelector('#reset-email').value.trim();
          if (!val || !val.includes('@')) return;
          store.addToast({
            type: 'info',
            title: 'Password reset link sent',
            description: `Recovery instructions dispatched to ${val}.`,
          });
          closeModal();
        });
      },
    });
  });

  document.getElementById('open-vendor-register-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Register New Vendor Account',
      subtitle:
        'Create a supplier profile to receive Purchase Orders and manage deliveries & invoices. Buyers can review and approve your profile in Vendor Management.',
      size: 'lg',
      bodyHtml: `
        <form id="vendor-reg-form" class="space-y-4">
          <div id="reg-error-box" class="alert alert-red font-medium hidden"></div>
          <div class="grid grid-cols-1 sm-grid-2 gap-4">
            <div>
              <label class="field-label">Company Name</label>
              <input name="companyName" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">Supply Category</label>
              <select name="category" class="select">
                <option>Industrial &amp; Logistics</option>
                <option>Wholesale &amp; Trading</option>
                <option>Manufacturing &amp; Assembly</option>
                <option>Hardware &amp; Equipment</option>
                <option>Precision Components</option>
                <option>Packaging &amp; Supply</option>
                <option>Logistics &amp; Distribution</option>
                <option>Facilities &amp; Services</option>
              </select>
            </div>
            <div>
              <label class="field-label">Primary Contact Name</label>
              <input name="contactName" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">Location (City)</label>
              <input name="location" type="text" required placeholder="e.g., Bengaluru" class="input" />
            </div>
            <div>
              <label class="field-label">Corporate Email</label>
              <input name="email" type="email" required class="input" />
            </div>
            <div>
              <label class="field-label">Phone</label>
              <input name="phone" type="text" required class="input" />
            </div>
            <div>
              <label class="field-label">GSTIN / Tax ID</label>
              <input name="taxId" type="text" required class="input font-mono" />
            </div>
            <div>
              <label class="field-label">Preferred Payment Terms</label>
              <select name="paymentTerms" class="select">
                <option value="Net 15">Net 15</option>
                <option value="Net 30" selected>Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
            <div class="sm-col-span-2">
              <label class="field-label">Account Password</label>
              <input name="password" type="password" required minlength="6" placeholder="Min. 6 characters" class="input" />
            </div>
          </div>
          <div>
            <label class="field-label">Dispatch Address</label>
            <input name="address" type="text" required class="input" />
          </div>
          <div>
            <label class="field-label">Usual Products Delivered (comma-separated, optional)</label>
            <input name="usualProducts" type="text" placeholder="e.g., CNC Machined Shafts, Industrial Bearings, Steel Fasteners" class="input" />
          </div>
          <div class="modal-footer">
            <button type="button" id="reg-cancel-btn" class="btn btn-md btn-outline">Cancel</button>
            <button type="submit" class="btn btn-md btn-gradient">Register &amp; Enter Vendor Portal</button>
          </div>
        </form>
      `,
      onMount: (slot) => {
        slot.querySelector('#reg-cancel-btn')?.addEventListener('click', closeModal);
        slot.querySelector('#vendor-reg-form')?.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.target);
          const payload = {
            companyName: String(fd.get('companyName') || ''),
            category: String(fd.get('category') || 'Industrial & Logistics'),
            contactName: String(fd.get('contactName') || ''),
            location: String(fd.get('location') || 'Bengaluru'),
            email: String(fd.get('email') || ''),
            phone: String(fd.get('phone') || ''),
            taxId: String(fd.get('taxId') || ''),
            paymentTerms: String(fd.get('paymentTerms') || 'Net 30'),
            password: String(fd.get('password') || ''),
            address: String(fd.get('address') || ''),
            usualProducts: String(fd.get('usualProducts') || ''),
          };
          const errBox = slot.querySelector('#reg-error-box');
          if (payload.password.trim().length < 6) {
            errBox.textContent = 'Password must be at least 6 characters.';
            errBox.classList.remove('hidden');
            return;
          }
          const res = store.registerVendorAccount(payload);
          if (!res.success) {
            errBox.textContent = res.error;
            errBox.classList.remove('hidden');
            return;
          }
          closeModal();
          navigate('/vendor/overview', { replace: true });
        });
      },
    });
  });
}

export function renderUnauthorizedPage({ requiredRole, attemptedPath }, navigate) {
  const { user } = store;
  const homePath = user?.role === 'vendor' ? '/vendor/overview' : '/buyer/overview';
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="unauth-shell">
      <div class="unauth-card space-y-6">
        <div class="unauth-icon">${icon('shield-alert', 'icon-2xl')}</div>
        <div class="space-y-2">
          <p class="font-mono text-xs font-semibold text-red-600">403 · Protected Resource</p>
          <h1 class="font-display text-2xl font-bold text-slate-900">Access Not Authorized</h1>
          <p class="text-sm leading-relaxed text-slate-600">
            Your active session is authorized as
            <span class="font-semibold text-slate-900">
              ${user?.role === 'buyer' ? 'Buyer' : 'Vendor'} (${escapeHtml(user?.email || '')})
            </span>.
            ${
              requiredRole
                ? `Accessing ${escapeHtml(attemptedPath || 'this page')} requires ${
                    requiredRole === 'buyer' ? 'Buyer' : 'Vendor'
                  } portal authorization.`
                : 'You do not have permission to open this protected page.'
            }
          </p>
        </div>

        <div class="flex flex-col sm-flex-row gap-3 justify-center pt-2">
          <button type="button" id="unauth-home-btn" class="btn btn-lg btn-primary">
            ${icon('arrow-left', 'icon-md')}
            <span>Return to ${user?.role === 'vendor' ? 'Vendor' : 'Buyer'} Dashboard</span>
          </button>
          <button type="button" id="unauth-logout-btn" class="btn btn-lg btn-outline">
            ${icon('log-out', 'icon-md')}
            <span>Sign In with Different Role</span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('unauth-home-btn')?.addEventListener('click', () => navigate(homePath));
  document.getElementById('unauth-logout-btn')?.addEventListener('click', () => {
    store.logout();
    navigate('/login');
  });
}
