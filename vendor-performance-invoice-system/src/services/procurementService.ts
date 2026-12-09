import { MEDIA_ASSETS } from '../assets/media';
import {
  INITIAL_DEAL_RATINGS,
  INITIAL_DELIVERIES,
  INITIAL_GRNS,
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_VENDORS,
} from '../data/sampleData';
import {
  AuthUser,
  DealRating,
  DeliveryRecord,
  GoodsReceipt,
  Invoice,
  PaymentRecord,
  Permission,
  PurchaseOrder,
  UserRole,
  Vendor,
} from '../data/types';

export interface ProcurementSnapshot {
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  deliveries: DeliveryRecord[];
  grns: GoodsReceipt[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  dealRatings: DealRating[];
}

interface AuthorizedAccount {
  user: Omit<AuthUser, 'token' | 'expiresAt'>;
  password: string;
}

const STORAGE_KEY = 'vpims_enterprise_store_v2';
const LEGACY_STORAGE_KEY = 'vpims_enterprise_store_v1';
const VENDOR_SEED_FLAG_KEY = 'vpims_synthetic_vendors_seeded_v1';
const AUTH_STORAGE_KEY = 'vpims_auth_session_v1';
const VENDOR_PROFILES_STORAGE_KEY = 'vpims_vendor_profiles_v1';
const VENDOR_ACCOUNTS_STORAGE_KEY = 'vpims_registered_vendor_accounts_v1';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours

export const BUYER_PERMISSIONS: Permission[] = [
  'buyer:overview:view',
  'buyer:vendors:manage',
  'buyer:po:create',
  'buyer:deliveries:view',
  'buyer:grn:inspect',
  'buyer:performance:view',
  'buyer:invoices:review',
  'buyer:payments:release',
  'buyer:analytics:view',
];

export const VENDOR_PERMISSIONS: Permission[] = [
  'vendor:overview:view',
  'vendor:profile:edit',
  'vendor:po:view',
  'vendor:po:respond',
  'vendor:deliveries:update',
  'vendor:invoices:submit',
  'vendor:invoices:view',
  'vendor:payments:view',
  'vendor:performance:view',
];

export const AUTHORIZED_ACCOUNTS: AuthorizedAccount[] = [
  {
    password: 'Buyer@2026',
    user: {
      id: 'USR-BUYER-01',
      name: 'Claire Bennett',
      email: 'claire.bennett@veridian-corp.com',
      role: 'buyer',
      title: 'VP of Strategic Procurement',
      organization: 'Veridian Global Holdings',
      avatar: MEDIA_ASSETS.buyerAvatar,
      permissions: BUYER_PERMISSIONS,
    },
  },
  {
    password: 'Buyer@2026',
    user: {
      id: 'USR-BUYER-02',
      name: 'Daniel Brooks',
      email: 'ap.controller@veridian-corp.com',
      role: 'buyer',
      title: 'Accounts Payable Controller',
      organization: 'Veridian Global Holdings',
      avatar: MEDIA_ASSETS.buyerAvatar,
      permissions: BUYER_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-101',
      name: 'Marcus Chen',
      email: 'marcus.chen@apexlogistics.com',
      role: 'vendor',
      title: 'Enterprise Account Director',
      organization: 'Apex Precision Logistics',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-101',
      permissions: VENDOR_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-102',
      name: 'Elena Rostova',
      email: 'elena.rostova@vertexhw.com',
      role: 'vendor',
      title: 'Key Account Lead',
      organization: 'Vertex Hardware Systems',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-102',
      permissions: VENDOR_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-103',
      name: 'David Patel',
      email: 'david.patel@nimbuscloud.io',
      role: 'vendor',
      title: 'Cloud Partner Director',
      organization: 'Nimbus Cloud Infrastructure',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-103',
      permissions: VENDOR_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-104',
      name: 'Hannah Brooks',
      email: 'hannah.brooks@kestrelpack.com',
      role: 'vendor',
      title: 'Supply Operations Lead',
      organization: 'Kestrel Packaging & Supply',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-104',
      permissions: VENDOR_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-105',
      name: 'Omar Al-Mansoor',
      email: 'omar@aegisfacilities.com',
      role: 'vendor',
      title: 'Regional Operations Director',
      organization: 'Aegis Facilities Group',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-105',
      permissions: VENDOR_PERMISSIONS,
    },
  },
  {
    password: 'Vendor@2026',
    user: {
      id: 'USR-VENDOR-106',
      name: 'Sofia Alvarez',
      email: 'sofia.alvarez@brightlineco.com',
      role: 'vendor',
      title: 'Enterprise Accounts Manager',
      organization: 'BrightLine Workplace Co.',
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: 'VND-106',
      permissions: VENDOR_PERMISSIONS,
    },
  },
];

export const VENDOR_DEMO_ACCOUNTS = AUTHORIZED_ACCOUNTS.filter(
  (entry) => entry.user.role === 'vendor'
).map((entry) => ({
  vendorId: entry.user.vendorId || '',
  organization: entry.user.organization,
  name: entry.user.name,
  email: entry.user.email,
  password: entry.password,
}));

export const DEMO_CREDENTIALS: Record<UserRole, { email: string; password: string }> = {
  buyer: {
    email: 'claire.bennett@veridian-corp.com',
    password: 'Buyer@2026',
  },
  vendor: {
    email: 'marcus.chen@apexlogistics.com',
    password: 'Vendor@2026',
  },
};

function createSessionUser(base: Omit<AuthUser, 'token' | 'expiresAt'>): AuthUser {
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return {
    ...base,
    token: `vpims_${base.role}_${Date.now()}_${randomSuffix}`,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
}

export const DEMO_USERS: Record<UserRole, () => AuthUser> = {
  buyer: () => createSessionUser(AUTHORIZED_ACCOUNTS[0].user),
  vendor: () => createSessionUser(AUTHORIZED_ACCOUNTS[2].user),
};

export type AuthResult =
  | { success: true; user: AuthUser }
  | { success: false; error: string };

function loadRegisteredVendorAccounts(): AuthorizedAccount[] {
  try {
    const raw = localStorage.getItem(VENDOR_ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuthorizedAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function registerVendorAccountRecord(params: {
  vendorId: string;
  companyName: string;
  contactName: string;
  email: string;
  password: string;
}): AuthResult {
  const normalizedEmail = params.email.trim().toLowerCase();
  const existingAll = [...AUTHORIZED_ACCOUNTS, ...loadRegisteredVendorAccounts()];
  if (existingAll.some((a) => a.user.email.toLowerCase() === normalizedEmail)) {
    return {
      success: false,
      error: 'An account with this email address already exists. Please sign in instead.',
    };
  }

  const newAccount: AuthorizedAccount = {
    password: params.password,
    user: {
      id: `USR-VENDOR-${params.vendorId.replace('VND-', '')}`,
      name: params.contactName.trim(),
      email: normalizedEmail,
      role: 'vendor',
      title: 'Vendor Account Representative',
      organization: params.companyName.trim(),
      avatar: MEDIA_ASSETS.vendorAvatar,
      vendorId: params.vendorId,
      permissions: VENDOR_PERMISSIONS,
    },
  };

  try {
    const prev = loadRegisteredVendorAccounts();
    localStorage.setItem(VENDOR_ACCOUNTS_STORAGE_KEY, JSON.stringify([...prev, newAccount]));
  } catch {
    // Ignore storage errors
  }

  return {
    success: true,
    user: createSessionUser(newAccount.user),
  };
}

export function authenticateUser(
  selectedRole: UserRole,
  email: string,
  password: string
): AuthResult {
  const normalizedEmail = email.trim().toLowerCase();
  const allAccounts = [...AUTHORIZED_ACCOUNTS, ...loadRegisteredVendorAccounts()];
  const account = allAccounts.find(
    (entry) => entry.user.email.toLowerCase() === normalizedEmail
  );

  if (!account) {
    return {
      success: false,
      error: 'Unauthorized: No registered Buyer or Vendor account matches this email address.',
    };
  }

  if (account.password !== password) {
    return {
      success: false,
      error: 'Authentication failed: Incorrect password for this corporate account.',
    };
  }

  if (account.user.role !== selectedRole) {
    const allowedLabel = account.user.role === 'buyer' ? 'Buyer Portal' : 'Vendor Portal';
    const attemptedLabel = selectedRole === 'buyer' ? 'Buyer Portal' : 'Vendor Portal';
    return {
      success: false,
      error: `Role authorization denied: This account is authorized for the ${allowedLabel}, not the ${attemptedLabel}.`,
    };
  }

  return {
    success: true,
    user: createSessionUser(account.user),
  };
}

export function isSessionValid(user: AuthUser | null): user is AuthUser {
  if (!user || !user.token || !user.role || !Array.isArray(user.permissions)) {
    return false;
  }
  return user.expiresAt > Date.now();
}

export function getInitialSnapshot(): ProcurementSnapshot {
  return {
    vendors: structuredClone(INITIAL_VENDORS),
    purchaseOrders: structuredClone(INITIAL_PURCHASE_ORDERS),
    deliveries: structuredClone(INITIAL_DELIVERIES),
    grns: structuredClone(INITIAL_GRNS),
    invoices: structuredClone(INITIAL_INVOICES),
    payments: structuredClone(INITIAL_PAYMENTS),
    dealRatings: structuredClone(INITIAL_DEAL_RATINGS),
  };
}

export function loadSnapshot(): ProcurementSnapshot {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    const alreadySeeded = localStorage.getItem(VENDOR_SEED_FLAG_KEY) === '1';

    if (!raw) {
      localStorage.setItem(VENDOR_SEED_FLAG_KEY, '1');
      return getInitialSnapshot();
    }

    const parsed = JSON.parse(raw) as Partial<ProcurementSnapshot>;
    if (!parsed.vendors || !parsed.purchaseOrders) {
      localStorage.setItem(VENDOR_SEED_FLAG_KEY, '1');
      return getInitialSnapshot();
    }

    let vendors = parsed.vendors ?? [];
    if (!alreadySeeded) {
      const existingEmails = new Set(vendors.map((v) => v.email.toLowerCase()));
      const existingIds = new Set(vendors.map((v) => v.id));
      const additions = structuredClone(INITIAL_VENDORS).filter(
        (seed) =>
          !existingIds.has(seed.id) &&
          !existingEmails.has(seed.email.toLowerCase())
      );
      vendors = [...vendors, ...additions];
      localStorage.setItem(VENDOR_SEED_FLAG_KEY, '1');
    }

    const hydrated: ProcurementSnapshot = {
      vendors,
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

export function saveSnapshot(snapshot: ProcurementSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearSnapshotStorage(): ProcurementSnapshot {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(VENDOR_PROFILES_STORAGE_KEY);
  return getInitialSnapshot();
}

export function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!isSessionValid(parsed)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredUser(user: AuthUser | null, remember: boolean): void {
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
