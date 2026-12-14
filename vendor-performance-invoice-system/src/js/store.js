import {
  AUTHORIZED_ACCOUNTS,
  CATEGORY_DEFAULT_PRODUCTS,
  INITIAL_DEAL_RATINGS,
  INITIAL_DELIVERIES,
  INITIAL_GRNS,
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_VENDORS,
  MEDIA_ASSETS,
  VENDOR_BACKGROUND_PROFILES,
  VENDOR_PERMISSIONS,
} from './data.js';

import { calculateWeightedScore } from './utils.js';

const STORAGE_KEY = 'vpims_enterprise_store_v3';
const LEGACY_STORAGE_KEYS = [
  'vpims_enterprise_store_v2',
  'vpims_enterprise_store_v1',
  'vpims_synthetic_vendors_seeded_v1',
  'vpims_vendor_profiles_v1',
];
const AUTH_STORAGE_KEY = 'vpims_auth_session_v1';
const VENDOR_PROFILES_STORAGE_KEY = 'vpims_vendor_profiles_v2';
const VENDOR_ACCOUNTS_STORAGE_KEY = 'vpims_registered_vendor_accounts_v2';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

function clone(value) {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));
}

function createSessionUser(base) {
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return {
    ...base,
    token: `vpims_${base.role}_${Date.now()}_${randomSuffix}`,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
}

export function isSessionValid(user) {
  if (!user || !user.token || !user.role || !Array.isArray(user.permissions)) {
    return false;
  }
  return user.expiresAt > Date.now();
}

function loadRegisteredVendorAccounts() {
  try {
    const raw = localStorage.getItem(VENDOR_ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getInitialSnapshot() {
  return {
    vendors: clone(INITIAL_VENDORS),
    purchaseOrders: clone(INITIAL_PURCHASE_ORDERS),
    deliveries: clone(INITIAL_DELIVERIES),
    grns: clone(INITIAL_GRNS),
    invoices: clone(INITIAL_INVOICES),
    payments: clone(INITIAL_PAYMENTS),
    dealRatings: clone(INITIAL_DEAL_RATINGS),
  };
}

export function saveSnapshot(snapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

const SEEDED_VENDOR_MAP = new Map(INITIAL_VENDORS.map((v) => [v.id, v]));
const SEEDED_PROFILE_MAP = new Map(VENDOR_BACKGROUND_PROFILES.map((p) => [p.vendorId, p]));

export function parseProductList(raw, category = 'Industrial & Logistics') {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((item) => String(item).trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  } else if (typeof raw === 'string' && raw.trim()) {
    const cleaned = raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  return [...(CATEGORY_DEFAULT_PRODUCTS[category] || ['General Procurement Supplies'])];
}

function hydrateVendorRecord(v) {
  const seed = SEEDED_VENDOR_MAP.get(v.id);
  const usualProducts =
    Array.isArray(v.usualProducts) && v.usualProducts.length > 0
      ? v.usualProducts
      : seed?.usualProducts
        ? clone(seed.usualProducts)
        : parseProductList([], v.category);
  const previousPerformance =
    Array.isArray(v.previousPerformance) && v.previousPerformance.length > 0
      ? v.previousPerformance
      : seed?.previousPerformance
        ? clone(seed.previousPerformance)
        : [];
  const deliveryHistory =
    Array.isArray(v.deliveryHistory) && v.deliveryHistory.length > 0
      ? v.deliveryHistory
      : seed?.deliveryHistory
        ? clone(seed.deliveryHistory)
        : [];
  return {
    ...v,
    usualProducts,
    previousPerformance,
    deliveryHistory,
  };
}

export function loadSnapshot() {
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      const initial = getInitialSnapshot();
      saveSnapshot(initial);
      return initial;
    }

    const parsed = JSON.parse(raw);
    if (!parsed.vendors || !parsed.purchaseOrders) {
      const initial = getInitialSnapshot();
      saveSnapshot(initial);
      return initial;
    }

    const hydrated = {
      vendors: (parsed.vendors ?? []).map(hydrateVendorRecord),
      purchaseOrders: parsed.purchaseOrders ?? [],
      deliveries: parsed.deliveries ?? [],
      grns: parsed.grns ?? [],
      invoices: parsed.invoices ?? [],
      payments: parsed.payments ?? [],
      dealRatings: parsed.dealRatings ?? [],
    };
    saveSnapshot(hydrated);
    return hydrated;
  } catch {
    return getInitialSnapshot();
  }
}

function loadStoredUser() {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const hasLegacyVendorId =
      parsed?.role === 'vendor' &&
      (!parsed.vendorId || String(parsed.vendorId).startsWith('VND-'));
    if (!isSessionValid(parsed) || hasLegacyVendorId) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredUser(user, remember) {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  if (!user) return;
  const serialized = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(AUTH_STORAGE_KEY, serialized);
  } else {
    sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
  }
}

export function loadSavedComparisonProfiles() {
  try {
    const raw = localStorage.getItem(VENDOR_PROFILES_STORAGE_KEY);
    if (!raw) return clone(VENDOR_BACKGROUND_PROFILES);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return clone(VENDOR_BACKGROUND_PROFILES);
    const hydrated = parsed.map((p) => {
      const seed = SEEDED_PROFILE_MAP.get(p.vendorId);
      return {
        ...p,
        usualProducts:
          Array.isArray(p.usualProducts) && p.usualProducts.length > 0
            ? p.usualProducts
            : seed?.usualProducts
              ? clone(seed.usualProducts)
              : parseProductList([], p.category),
        previousPerformance:
          Array.isArray(p.previousPerformance) && p.previousPerformance.length > 0
            ? p.previousPerformance
            : seed?.previousPerformance
              ? clone(seed.previousPerformance)
              : [],
        priorDeliveries:
          Array.isArray(p.priorDeliveries) && p.priorDeliveries.length > 0
            ? p.priorDeliveries
            : seed?.priorDeliveries
              ? clone(seed.priorDeliveries)
              : [],
      };
    });
    saveComparisonProfiles(hydrated);
    return hydrated;
  } catch {
    return clone(VENDOR_BACKGROUND_PROFILES);
  }
}

export function saveComparisonProfiles(profiles) {
  try {
    localStorage.setItem(VENDOR_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage errors
  }
}

const listeners = new Set();

export const store = {
  user: loadStoredUser(),
  snapshot: loadSnapshot(),
  comparisonProfiles: loadSavedComparisonProfiles(),
  toasts: [],
  mobileMenuOpen: false,

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  notify() {
    for (const fn of listeners) {
      fn();
    }
  },

  isAuthenticated() {
    return isSessionValid(this.user);
  },

  hasPermission(permission) {
    if (!isSessionValid(this.user)) return false;
    return this.user.permissions.includes(permission);
  },

  requirePermission(permission) {
    if (!this.hasPermission(permission)) {
      this.addToast({
        type: 'error',
        title: 'Action unauthorized',
        description: 'Your active role does not have permission to perform this operation.',
      });
      return false;
    }
    return true;
  },

  dismissToast(id) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  },

  addToast(toast) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.toasts = [...this.toasts, { ...toast, id }];
    this.notify();
    setTimeout(() => {
      this.dismissToast(id);
    }, 4200);
  },

  login(selectedRole, email, password, remember) {
    const normalizedEmail = email.trim().toLowerCase();
    const allAccounts = [...AUTHORIZED_ACCOUNTS, ...loadRegisteredVendorAccounts()];
    const account = allAccounts.find(
      (entry) => entry.user.email.toLowerCase() === normalizedEmail
    );

    let result;
    if (!account) {
      result = {
        success: false,
        error: 'Unauthorized: No registered Buyer or Vendor account matches this email address.',
      };
    } else if (account.password !== password) {
      result = {
        success: false,
        error: 'Authentication failed: Incorrect password for this corporate account.',
      };
    } else if (account.user.role !== selectedRole) {
      const allowedLabel = account.user.role === 'buyer' ? 'Buyer Portal' : 'Vendor Portal';
      const attemptedLabel = selectedRole === 'buyer' ? 'Buyer Portal' : 'Vendor Portal';
      result = {
        success: false,
        error: `Role authorization denied: This account is authorized for the ${allowedLabel}, not the ${attemptedLabel}.`,
      };
    } else {
      result = {
        success: true,
        user: createSessionUser(account.user),
      };
    }

    if (!result.success) {
      this.addToast({
        type: 'error',
        title: 'Authorization failed',
        description: result.error,
      });
      return result;
    }

    this.user = result.user;
    saveStoredUser(result.user, remember);
    this.addToast({
      type: 'success',
      title: `Authorized as ${result.user.name}`,
      description: `${selectedRole === 'buyer' ? 'Buyer Procurement Workspace' : 'Vendor Partner Portal'} unlocked.`,
    });
    this.notify();
    return result;
  },

  registerVendorAccount(input) {
    const latestSnapshot = loadSnapshot();
    const existingMax = latestSnapshot.vendors.reduce((max, v) => {
      const parsed = Number.parseInt(String(v.id).replace(/^V/i, ''), 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, 8);
    const nextNum = existingMax + 1;
    const nextVendorId = `V${String(nextNum).padStart(3, '0')}`;

    const normalizedEmail = input.email.trim().toLowerCase();
    const existingAll = [...AUTHORIZED_ACCOUNTS, ...loadRegisteredVendorAccounts()];
    if (existingAll.some((a) => a.user.email.toLowerCase() === normalizedEmail)) {
      const err = {
        success: false,
        error: 'An account with this email address already exists. Please sign in instead.',
      };
      this.addToast({
        type: 'error',
        title: 'Registration failed',
        description: err.error,
      });
      return err;
    }

    const newAccount = {
      password: input.password,
      user: {
        id: `USR-VENDOR-${nextVendorId}`,
        name: input.contactName.trim(),
        email: normalizedEmail,
        role: 'vendor',
        title: 'Vendor Account Representative',
        organization: input.companyName.trim(),
        avatar: MEDIA_ASSETS.vendorAvatar,
        vendorId: nextVendorId,
        permissions: VENDOR_PERMISSIONS,
      },
    };

    try {
      const prev = loadRegisteredVendorAccounts();
      localStorage.setItem(VENDOR_ACCOUNTS_STORAGE_KEY, JSON.stringify([...prev, newAccount]));
    } catch {
      // Ignore storage errors
    }

    const sessionUser = createSessionUser(newAccount.user);
    const category = input.category || 'Industrial & Logistics';
    const newVendor = {
      id: nextVendorId,
      name: input.companyName.trim(),
      shortName: input.companyName.trim(),
      category,
      contactName: input.contactName.trim(),
      location: (input.location || 'Bengaluru').trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      address: input.address.trim(),
      taxId: input.taxId.trim() || 'Pending GSTIN',
      paymentTerms: input.paymentTerms,
      bankAccountMasked: '•••• 0000 (Pending Setup)',
      status: 'Under Review',
      rating: 0,
      onTimeRate: 0,
      qualityScore: 0,
      fulfilmentRate: 0,
      invoiceAccuracy: 0,
      overallScore: 0,
      totalSpend: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
      usualProducts: parseProductList(input.usualProducts, category),
      previousPerformance: [],
      deliveryHistory: [],
    };

    this.snapshot = {
      ...latestSnapshot,
      vendors: [newVendor, ...latestSnapshot.vendors],
    };
    saveSnapshot(this.snapshot);
    this.user = sessionUser;
    saveStoredUser(sessionUser, true);

    this.addToast({
      type: 'success',
      title: 'Vendor account registered',
      description: `${newVendor.name} (${newVendor.id}) registered and sent to Buyer Vendor Management.`,
    });
    this.notify();
    return { success: true, user: sessionUser };
  },

  switchDemoRole(role) {
    let base = AUTHORIZED_ACCOUNTS[0].user;
    if (role === 'vendor') {
      const preferredVendor =
        this.snapshot.vendors.find((v) => v.id === 'V001') || this.snapshot.vendors[0];
      const matchedAccount = preferredVendor
        ? AUTHORIZED_ACCOUNTS.find((a) => a.user.vendorId === preferredVendor.id)
        : null;
      if (matchedAccount) {
        base = matchedAccount.user;
      } else if (preferredVendor) {
        base = {
          id: `USR-VENDOR-${preferredVendor.id}`,
          name: preferredVendor.contactName || 'Vendor Representative',
          email: preferredVendor.email || 'vendor@partner.in',
          role: 'vendor',
          title: 'Vendor Account Representative',
          organization: preferredVendor.name,
          avatar: MEDIA_ASSETS.vendorAvatar,
          vendorId: preferredVendor.id,
          permissions: VENDOR_PERMISSIONS,
        };
      } else {
        base = AUTHORIZED_ACCOUNTS[2].user;
      }
    }
    const nextUser = createSessionUser(base);
    this.user = nextUser;
    saveStoredUser(nextUser, true);
    this.addToast({
      type: 'info',
      title: `Authorized as ${role === 'buyer' ? 'Buyer' : 'Vendor'}`,
      description: `Viewing as ${nextUser.name} (${nextUser.organization}).`,
    });
    this.notify();
  },

  selectVendorWorkspace(vendorId) {
    if (!this.user || this.user.role !== 'vendor') return;
    const target = this.snapshot.vendors.find((v) => v.id === vendorId);
    if (!target) return;
    this.user = {
      ...this.user,
      vendorId: target.id,
      organization: target.name,
      name: target.contactName || this.user.name,
    };
    saveStoredUser(this.user, true);
    this.addToast({
      type: 'info',
      title: `Switched to ${target.name}`,
      description: `Viewing Vendor Portal as ${target.id}.`,
    });
    this.notify();
  },

  logout() {
    this.user = null;
    saveStoredUser(null, false);
    this.addToast({
      type: 'info',
      title: 'Signed out',
      description: 'Protected session token revoked and cleared.',
    });
    this.notify();
  },

  updateVendor(id, updates) {
    if (!this.hasPermission('buyer:vendors:manage') && !this.hasPermission('vendor:profile:edit')) {
      this.requirePermission('buyer:vendors:manage');
      return;
    }

    const existingVendor = this.snapshot.vendors.find((v) => v.id === id);
    const normalizedUpdates = { ...updates };
    if ('usualProducts' in normalizedUpdates) {
      normalizedUpdates.usualProducts = parseProductList(
        normalizedUpdates.usualProducts,
        normalizedUpdates.category || existingVendor?.category || 'Industrial & Logistics'
      );
    }

    const exists = Boolean(existingVendor);
    const nextVendors = exists
      ? this.snapshot.vendors.map((v) => (v.id === id ? { ...v, ...normalizedUpdates } : v))
      : [
          {
            id,
            name: normalizedUpdates.name || 'Vendor Partner',
            shortName: normalizedUpdates.name || 'Vendor Partner',
            category: normalizedUpdates.category || 'Industrial & Logistics',
            contactName: normalizedUpdates.contactName || '',
            location: normalizedUpdates.location || 'Bengaluru',
            email: normalizedUpdates.email || '',
            phone: normalizedUpdates.phone || '',
            address: normalizedUpdates.address || '',
            taxId: normalizedUpdates.taxId || 'Pending GSTIN',
            paymentTerms: normalizedUpdates.paymentTerms || 'Net 30',
            bankAccountMasked: normalizedUpdates.bankAccountMasked || '•••• 0000 (Pending Setup)',
            status: normalizedUpdates.status || (this.user?.role === 'vendor' ? 'Under Review' : 'Active'),
            rating: normalizedUpdates.rating ?? 0,
            onTimeRate: normalizedUpdates.onTimeRate ?? 0,
            qualityScore: normalizedUpdates.qualityScore ?? 0,
            fulfilmentRate: normalizedUpdates.fulfilmentRate ?? 0,
            invoiceAccuracy: normalizedUpdates.invoiceAccuracy ?? 0,
            overallScore: normalizedUpdates.overallScore ?? 0,
            totalSpend: normalizedUpdates.totalSpend ?? 0,
            joinedDate: new Date().toISOString().slice(0, 10),
            usualProducts:
              normalizedUpdates.usualProducts ||
              parseProductList([], normalizedUpdates.category || 'Industrial & Logistics'),
            previousPerformance: [],
            deliveryHistory: [],
          },
          ...this.snapshot.vendors,
        ];

    this.snapshot = { ...this.snapshot, vendors: nextVendors };
    saveSnapshot(this.snapshot);

    if (this.comparisonProfiles.some((p) => p.vendorId === id)) {
      this.comparisonProfiles = this.comparisonProfiles.map((p) =>
        p.vendorId === id
          ? {
              ...p,
              vendorName: normalizedUpdates.name || p.vendorName,
              category: normalizedUpdates.category || p.category,
              usualProducts: normalizedUpdates.usualProducts || p.usualProducts,
            }
          : p
      );
      saveComparisonProfiles(this.comparisonProfiles);
    }

    if (this.user && this.user.role === 'vendor' && this.user.vendorId === id) {
      this.user = {
        ...this.user,
        organization: normalizedUpdates.name || this.user.organization,
        name: normalizedUpdates.contactName || this.user.name,
      };
      saveStoredUser(this.user, true);
    }

    this.addToast({
      type: 'success',
      title: 'Vendor profile updated',
      description: `Changes saved for ${normalizedUpdates.name || id} and synced with Buyer Portal.`,
    });
    this.notify();
  },

  deleteVendor(id) {
    if (!this.requirePermission('buyer:vendors:manage')) return;
    const target = this.snapshot.vendors.find((v) => v.id === id);
    this.snapshot = {
      ...this.snapshot,
      vendors: this.snapshot.vendors.filter((v) => v.id !== id),
    };
    saveSnapshot(this.snapshot);
    const nextProfiles = this.comparisonProfiles.filter((p) => p.vendorId !== id);
    if (nextProfiles.length !== this.comparisonProfiles.length) {
      this.comparisonProfiles = nextProfiles;
      saveComparisonProfiles(this.comparisonProfiles);
    }
    this.addToast({
      type: 'info',
      title: 'Vendor removed',
      description: `${target?.name || id} has been removed from active suppliers.`,
    });
    this.notify();
  },

  createPurchaseOrder(input) {
    if (!this.requirePermission('buyer:po:create')) return null;
    const vendor = this.snapshot.vendors.find((v) => v.id === input.vendorId);
    const totalAmount = input.items.reduce(
      (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
      0
    );
    const maxPoNum = this.snapshot.purchaseOrders.reduce((max, p) => {
      const n = Number.parseInt(String(p.id).replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 1031);
    const nextId = `PO${maxPoNum + 1}`;
    const newPO = {
      id: nextId,
      vendorId: input.vendorId,
      vendorName: vendor?.name || 'Selected Vendor',
      title: input.title,
      category: input.category,
      items: input.items,
      totalAmount,
      issueDate: new Date().toISOString().slice(0, 10),
      expectedDeliveryDate: input.expectedDeliveryDate,
      status: 'Pending',
      notes: input.notes,
    };

    this.snapshot = {
      ...this.snapshot,
      purchaseOrders: [newPO, ...this.snapshot.purchaseOrders],
    };
    saveSnapshot(this.snapshot);
    this.addToast({
      type: 'success',
      title: `Purchase Order ${nextId} issued`,
      description: `Dispatched to ${newPO.vendorName} for response.`,
    });
    this.notify();
    return newPO;
  },

  respondToPurchaseOrder(poId, decision, note) {
    if (!this.requirePermission('vendor:po:respond')) return;
    const today = new Date().toISOString().slice(0, 10);
    const po = this.snapshot.purchaseOrders.find((p) => p.id === poId);
    const nextStatus = decision === 'Accepted' ? 'Processing' : decision;
    const updatedPOs = this.snapshot.purchaseOrders.map((p) =>
      p.id === poId
        ? { ...p, status: nextStatus, vendorResponseNote: note, respondedAt: today }
        : p
    );

    let updatedDeliveries = this.snapshot.deliveries;
    if (decision === 'Accepted' && po && !this.snapshot.deliveries.some((d) => d.poId === poId)) {
      const delNum = String(poId).replace(/\D/g, '') || `${1028 + this.snapshot.deliveries.length}`;
      const newDelivery = {
        id: `DEL-${delNum}`,
        poId,
        vendorId: po.vendorId,
        vendorName: po.vendorName,
        carrier: 'BlueDart Surface Freight',
        trackingNumber: `TRK-${Math.floor(10000000 + Math.random() * 89999999)}`,
        dispatchDate: today,
        estimatedArrival: po.expectedDeliveryDate,
        status: 'Scheduled',
        milestones: [
          {
            timestamp: `${today} 09:00`,
            location: 'Supplier Fulfillment Center',
            note: 'Order accepted and queued for carrier pickup',
            status: 'Scheduled',
          },
        ],
      };
      updatedDeliveries = [newDelivery, ...this.snapshot.deliveries];
    }

    this.snapshot = {
      ...this.snapshot,
      purchaseOrders: updatedPOs,
      deliveries: updatedDeliveries,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: decision === 'Accepted' ? 'success' : 'info',
      title: `${poId} ${decision}`,
      description:
        decision === 'Accepted'
          ? 'Delivery schedule initialized and synced with Buyer portal.'
          : 'Rejection reason recorded and sent to Buyer.',
    });
    this.notify();
  },

  updateDeliveryStatus(poId, status, carrier, trackingNumber, location, note) {
    if (!this.requirePermission('vendor:deliveries:update')) return;
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const today = new Date().toISOString().slice(0, 10);

    const po = this.snapshot.purchaseOrders.find((p) => p.id === poId);
    const existing = this.snapshot.deliveries.find((d) => d.poId === poId);
    const milestone = { timestamp: nowStamp, location, note, status };

    let updatedDeliveries;
    if (existing) {
      updatedDeliveries = this.snapshot.deliveries.map((d) =>
        d.poId === poId
          ? {
              ...d,
              carrier,
              trackingNumber,
              status,
              deliveredDate: status === 'Delivered' ? today : d.deliveredDate,
              delayReason: status === 'Delayed' ? note : undefined,
              milestones: [...d.milestones, milestone],
            }
          : d
      );
    } else {
      const delNum = String(poId).replace(/\D/g, '') || `${1028 + this.snapshot.deliveries.length}`;
      const newDelivery = {
        id: `DEL-${delNum}`,
        poId,
        vendorId: po?.vendorId || 'V001',
        vendorName: po?.vendorName || 'Vendor',
        carrier,
        trackingNumber,
        dispatchDate: today,
        estimatedArrival: po?.expectedDeliveryDate || today,
        deliveredDate: status === 'Delivered' ? today : undefined,
        status,
        delayReason: status === 'Delayed' ? note : undefined,
        milestones: [milestone],
      };
      updatedDeliveries = [newDelivery, ...this.snapshot.deliveries];
    }

    const updatedPOs = this.snapshot.purchaseOrders.map((p) => {
      if (p.id !== poId) return p;
      if (status === 'Delivered') return { ...p, status: 'Delivered' };
      if (status === 'Delayed') return { ...p, status: 'Delayed' };
      if (status === 'In Transit' || status === 'Picked Up' || status === 'Out for Delivery') {
        return { ...p, status: 'In Transit' };
      }
      return p;
    });

    this.snapshot = {
      ...this.snapshot,
      deliveries: updatedDeliveries,
      purchaseOrders: updatedPOs,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: 'success',
      title: `Shipment updated for ${poId}`,
      description: `Status set to ${status} (${trackingNumber}).`,
    });
    this.notify();
  },

  logGoodsReceipt(input) {
    if (!this.requirePermission('buyer:grn:inspect')) return;
    const today = new Date().toISOString().slice(0, 10);
    const po = this.snapshot.purchaseOrders.find((p) => p.id === input.poId);
    if (!po) return;

    const orderedQty = po.items.reduce((sum, i) => sum + Number(i.quantity), 0);
    const receivedQty = Math.max(0, Number(input.receivedQty || 0));
    const acceptedQty = Math.min(receivedQty, Math.max(0, Number(input.acceptedQty || 0)));
    const unitAverage = orderedQty > 0 ? po.totalAmount / orderedQty : po.totalAmount;
    const acceptedValue = Math.round(acceptedQty * unitAverage);
    const rejectedQty = Math.max(0, receivedQty - acceptedQty);

    const maxGrnNum = this.snapshot.grns.reduce((max, g) => {
      const n = Number.parseInt(String(g.id).replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 1028);
    const newGRN = {
      id: `GRN-${maxGrnNum + 1}`,
      poId: po.id,
      vendorId: po.vendorId,
      vendorName: po.vendorName,
      receivedDate: today,
      inspectorName: input.inspectorName,
      orderedQty,
      receivedQty,
      acceptedQty,
      rejectedQty,
      acceptedValue,
      inspectionStatus: input.inspectionStatus,
      notes: input.notes,
    };

    const updatedPOs = this.snapshot.purchaseOrders.map((p) =>
      p.id === po.id ? { ...p, status: 'Delivered' } : p
    );

    const updatedDeliveries =
      input.inspectionStatus === 'Failed'
        ? this.snapshot.deliveries
        : this.snapshot.deliveries.map((d) =>
            d.poId === po.id
              ? {
                  ...d,
                  status: 'Delivered',
                  deliveredDate: d.deliveredDate || today,
                  delayReason: undefined,
                }
              : d
          );

    const updatedInvoices = this.snapshot.invoices.map((inv) => {
      if (inv.poId !== po.id) return inv;
      const matchStatus =
        Math.abs(inv.billedAmount - acceptedValue) < 1 &&
        Math.abs(inv.poAmount - acceptedValue) < 1
          ? 'Matched'
          : 'Variance Detected';
      return {
        ...inv,
        grnId: newGRN.id,
        grnAmount: acceptedValue,
        matchStatus,
      };
    });

    this.snapshot = {
      ...this.snapshot,
      grns: [newGRN, ...this.snapshot.grns],
      purchaseOrders: updatedPOs,
      deliveries: updatedDeliveries,
      invoices: updatedInvoices,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: 'success',
      title: `Goods Receipt logged for ${input.poId}`,
      description: `Inspection marked as ${input.inspectionStatus}. 3-way match values synced.`,
    });
    this.notify();
  },

  submitVendorInvoice(input) {
    if (!this.requirePermission('vendor:invoices:submit')) return;
    const today = new Date().toISOString().slice(0, 10);
    const po = this.snapshot.purchaseOrders.find((p) => p.id === input.poId);
    const grn = this.snapshot.grns.find((g) => g.poId === input.poId);
    if (!po) return;

    const grnAmount = grn ? grn.acceptedValue : 0;
    let matchStatus = 'Pending GRN';
    if (grn) {
      matchStatus =
        Math.abs(input.billedAmount - po.totalAmount) < 1 &&
        Math.abs(input.billedAmount - grnAmount) < 1
          ? 'Matched'
          : 'Variance Detected';
    }

    const maxInvNum = this.snapshot.invoices.reduce((max, inv) => {
      const n = Number.parseInt(String(inv.id).replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 507);
    const nextInvId = `INV${maxInvNum + 1}`;
    const newInvoice = {
      id: nextInvId,
      invoiceNumber: input.invoiceNumber || nextInvId,
      poId: po.id,
      grnId: grn?.id,
      vendorId: po.vendorId,
      vendorName: po.vendorName,
      submittedDate: today,
      dueDate: input.dueDate,
      poAmount: po.totalAmount,
      grnAmount,
      billedAmount: input.billedAmount,
      taxAmount: input.taxAmount,
      matchStatus,
      status: 'Under Review',
      notes: input.notes,
    };

    this.snapshot = {
      ...this.snapshot,
      invoices: [newInvoice, ...this.snapshot.invoices],
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: 'success',
      title: `Invoice ${newInvoice.invoiceNumber} submitted`,
      description: 'Sent to Buyer Accounts Payable for 3-way match verification.',
    });
    this.notify();
  },

  reviewInvoice(invoiceId, decision, reason) {
    if (!this.requirePermission('buyer:invoices:review')) return;
    const target = this.snapshot.invoices.find((i) => i.id === invoiceId);
    if (!target) return;

    const updatedInvoices = this.snapshot.invoices.map((inv) =>
      inv.id === invoiceId
        ? {
            ...inv,
            status: decision,
            rejectionReason: decision === 'Rejected' ? reason : undefined,
          }
        : inv
    );

    let updatedPayments = this.snapshot.payments;
    if (decision === 'Approved') {
      const existingPay = this.snapshot.payments.find((p) => p.invoiceId === invoiceId);
      if (existingPay) {
        updatedPayments = this.snapshot.payments.map((p) =>
          p.invoiceId === invoiceId && p.status !== 'Paid'
            ? { ...p, amount: target.billedAmount, status: 'Pending' }
            : p
        );
      } else {
        const maxPayNum = this.snapshot.payments.reduce((max, p) => {
          const n = Number.parseInt(String(p.id).replace(/\D/g, ''), 10);
          return Number.isFinite(n) ? Math.max(max, n) : max;
        }, 207);
        const newPayment = {
          id: `PAY${maxPayNum + 1}`,
          invoiceId: target.id,
          invoiceNumber: target.invoiceNumber,
          poId: target.poId,
          vendorId: target.vendorId,
          vendorName: target.vendorName,
          amount: target.billedAmount,
          dueDate: target.dueDate,
          paidDate: null,
          method: 'NEFT / RTGS',
          referenceCode: `UTR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          status: 'Pending',
        };
        updatedPayments = [newPayment, ...this.snapshot.payments];
      }
    } else if (decision === 'Rejected') {
      updatedPayments = this.snapshot.payments.map((p) =>
        p.invoiceId === invoiceId && p.status !== 'Paid'
          ? { ...p, status: 'Rejected' }
          : p
      );
    }

    this.snapshot = {
      ...this.snapshot,
      invoices: updatedInvoices,
      payments: updatedPayments,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: decision === 'Approved' ? 'success' : 'info',
      title: `Invoice ${decision}`,
      description:
        decision === 'Approved'
          ? 'Payment queued in Payment Management.'
          : 'Rejection feedback sent to vendor portal.',
    });
    this.notify();
  },

  markPaymentPaid(paymentId, method, referenceCode) {
    if (!this.requirePermission('buyer:payments:release')) return;
    const today = new Date().toISOString().slice(0, 10);
    const target = this.snapshot.payments.find((p) => p.id === paymentId);
    if (!target) return;

    const linkedInvoice = this.snapshot.invoices.find((inv) => inv.id === target.invoiceId);
    const settledAmount = target.amount > 0 ? target.amount : linkedInvoice?.billedAmount || 0;

    const updatedPayments = this.snapshot.payments.map((p) =>
      p.id === paymentId
        ? { ...p, amount: settledAmount, status: 'Paid', paidDate: today, method, referenceCode }
        : p
    );
    const updatedInvoices = this.snapshot.invoices.map((inv) =>
      inv.id === target.invoiceId ? { ...inv, status: 'Paid' } : inv
    );
    const updatedPOs = this.snapshot.purchaseOrders.map((po) =>
      po.id === target.poId ? { ...po, status: 'Closed' } : po
    );
    const wasPaid = target.status === 'Paid';
    const updatedVendors = wasPaid
      ? this.snapshot.vendors
      : this.snapshot.vendors.map((v) =>
          v.id === target.vendorId ? { ...v, totalSpend: (v.totalSpend || 0) + settledAmount } : v
        );

    this.snapshot = {
      ...this.snapshot,
      payments: updatedPayments,
      invoices: updatedInvoices,
      purchaseOrders: updatedPOs,
      vendors: updatedVendors,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: 'success',
      title: 'Payment settled',
      description: `Reference ${referenceCode} recorded. Invoice and PO marked complete.`,
    });
    this.notify();
  },

  submitDealRating(input) {
    if (!this.requirePermission('buyer:performance:view')) return;
    const today = new Date().toISOString().slice(0, 10);
    const po = this.snapshot.purchaseOrders.find((p) => p.id === input.poId);
    if (!po) return;

    const delivery = this.snapshot.deliveries.find((d) => d.poId === po.id);
    const overallRating = Number(
      (
        (input.deliveryRating +
          input.qualityRating +
          input.communicationRating +
          input.pricingRating) /
        4
      ).toFixed(1)
    );

    const existing = this.snapshot.dealRatings.find((r) => r.poId === po.id);
    const nextRating = {
      id: existing?.id || `RAT-${801 + this.snapshot.dealRatings.length}`,
      poId: po.id,
      poTitle: po.title,
      vendorId: po.vendorId,
      vendorName: po.vendorName,
      dealValue: po.totalAmount,
      completedDate: delivery?.deliveredDate || po.expectedDeliveryDate || today,
      ratedDate: today,
      ratedBy: this.user?.name || 'Buyer Lead',
      overallRating,
      deliveryRating: input.deliveryRating,
      qualityRating: input.qualityRating,
      communicationRating: input.communicationRating,
      pricingRating: input.pricingRating,
      wouldRehire: input.wouldRehire,
      comment: input.comment.trim(),
    };

    const updatedRatings = existing
      ? this.snapshot.dealRatings.map((r) => (r.poId === po.id ? nextRating : r))
      : [nextRating, ...this.snapshot.dealRatings];

    const vendorRatings = updatedRatings.filter((r) => r.vendorId === po.vendorId);
    const avgDeliveryPct = Math.round(
      (vendorRatings.reduce((sum, r) => sum + r.deliveryRating, 0) / vendorRatings.length) * 20
    );
    const avgQualityPct = Math.round(
      (vendorRatings.reduce((sum, r) => sum + r.qualityRating, 0) / vendorRatings.length) * 20
    );

    const updatedVendors = this.snapshot.vendors.map((v) => {
      if (v.id !== po.vendorId) return v;
      const fulfilment = v.fulfilmentRate ?? 90;
      const invoiceAcc = v.invoiceAccuracy ?? 90;
      const weighted = calculateWeightedScore(avgDeliveryPct, avgQualityPct, fulfilment, invoiceAcc);
      return {
        ...v,
        onTimeRate: avgDeliveryPct,
        qualityScore: avgQualityPct,
        overallScore: weighted,
        rating: Math.round(weighted),
      };
    });

    this.snapshot = {
      ...this.snapshot,
      dealRatings: updatedRatings,
      vendors: updatedVendors,
    };
    saveSnapshot(this.snapshot);

    this.addToast({
      type: 'success',
      title: `Post-deal rating saved for ${input.poId}`,
      description: 'Vendor performance scores and Performance Overview updated.',
    });
    this.notify();
  },

  addComparisonProfile(profile) {
    this.comparisonProfiles = [...this.comparisonProfiles, profile];
    saveComparisonProfiles(this.comparisonProfiles);
    this.addToast({
      type: 'success',
      title: 'Vendor profile added',
      description: `${profile.vendorName} added for comparison and background verification.`,
    });
    this.notify();
  },

  addPriorClientDelivery(vendorProfile, delivery) {
    const exists = this.comparisonProfiles.some((p) => p.vendorId === vendorProfile.vendorId);
    if (exists) {
      this.comparisonProfiles = this.comparisonProfiles.map((p) =>
        p.vendorId === vendorProfile.vendorId
          ? { ...p, priorDeliveries: [delivery, ...p.priorDeliveries] }
          : p
      );
    } else {
      this.comparisonProfiles = [
        ...this.comparisonProfiles,
        {
          ...vendorProfile,
          priorDeliveries: [delivery, ...vendorProfile.priorDeliveries],
        },
      ];
    }
    saveComparisonProfiles(this.comparisonProfiles);
    this.addToast({
      type: 'success',
      title: 'Prior delivery logged',
      description: `Added verified client history for ${vendorProfile.vendorName}.`,
    });
    this.notify();
  },
};

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    store.snapshot = loadSnapshot();
    store.notify();
  }
});

setInterval(() => {
  if (store.user && !isSessionValid(store.user)) {
    store.user = null;
    saveStoredUser(null, false);
    store.addToast({
      type: 'error',
      title: 'Session expired',
      description: 'Please sign in again to access protected procurement pages.',
    });
  }
}, 30000);
