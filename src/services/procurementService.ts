import { MEDIA_ASSETS } from '../assets/media';
import {
  INITIAL_DELIVERIES,
  INITIAL_GRNS,
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_VENDORS,
} from '../data/sampleData';
import {
  AuthUser,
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
}

interface AuthorizedAccount {
  user: Omit<AuthUser, 'token' | 'expiresAt'>;
  password: string;
}

const STORAGE_KEY = 'vpims_enterprise_store_v2';
const LEGACY_STORAGE_KEY = 'vpims_enterprise_store_v1';
const AUTH_STORAGE_KEY = 'vpims_auth_session_v1';
const VENDOR_PROFILES_STORAGE_KEY = 'vpims_vendor_profiles_v1';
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
];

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

export function authenticateUser(
  selectedRole: UserRole,
  email: string,
  password: string
): AuthResult {
  const normalizedEmail = email.trim().toLowerCase();
  const account = AUTHORIZED_ACCOUNTS.find(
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
  };
}

export function loadSnapshot(): ProcurementSnapshot {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialSnapshot();
    const parsed = JSON.parse(raw) as ProcurementSnapshot;
    if (!parsed.vendors || !parsed.purchaseOrders) {
      return getInitialSnapshot();
    }
    return parsed;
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
