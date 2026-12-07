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

const STORAGE_KEY = 'vpims_enterprise_store_v1';
const AUTH_STORAGE_KEY = 'vpims_auth_session_v1';

export const DEMO_USERS: Record<UserRole, AuthUser> = {
  buyer: {
    id: 'USR-BUYER-01',
    name: 'Claire Bennett',
    email: 'claire.bennett@veridian-corp.com',
    role: 'buyer',
    title: 'VP of Strategic Procurement',
    organization: 'Veridian Global Holdings',
    avatar: MEDIA_ASSETS.buyerAvatar,
  },
  vendor: {
    id: 'USR-VENDOR-101',
    name: 'Marcus Chen',
    email: 'marcus.chen@apexlogistics.com',
    role: 'vendor',
    title: 'Enterprise Account Director',
    organization: 'Apex Precision Logistics',
    avatar: MEDIA_ASSETS.vendorAvatar,
    vendorId: 'VND-101',
  },
};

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
  return getInitialSnapshot();
}

export function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveStoredUser(user: AuthUser | null, remember: boolean): void {
  if (!user) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  if (remember) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}
