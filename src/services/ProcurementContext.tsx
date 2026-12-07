import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuthUser,
  DeliveryRecord,
  DeliveryStatus,
  GoodsReceipt,
  InspectionStatus,
  Invoice,
  MatchStatus,
  PaymentRecord,
  POItem,
  PurchaseOrder,
  ToastMessage,
  UserRole,
  Vendor,
} from '../data/types';
import {
  clearSnapshotStorage,
  DEMO_USERS,
  loadSnapshot,
  loadStoredUser,
  ProcurementSnapshot,
  saveSnapshot,
  saveStoredUser,
} from '../services/procurementService';

interface CreatePOInput {
  vendorId: string;
  title: string;
  category: string;
  expectedDeliveryDate: string;
  notes?: string;
  items: POItem[];
}

interface SubmitInvoiceInput {
  poId: string;
  invoiceNumber: string;
  billedAmount: number;
  taxAmount: number;
  dueDate: string;
  notes?: string;
}

interface LogGRNInput {
  poId: string;
  inspectorName: string;
  receivedQty: number;
  acceptedQty: number;
  inspectionStatus: InspectionStatus;
  notes: string;
}

interface ProcurementContextValue {
  user: AuthUser | null;
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  deliveries: DeliveryRecord[];
  grns: GoodsReceipt[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  toasts: ToastMessage[];
  login: (role: UserRole, email: string, remember: boolean) => void;
  switchDemoRole: (role: UserRole) => void;
  logout: () => void;
  resetDemoData: () => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Vendor CRUD
  addVendor: (vendor: Omit<Vendor, 'id' | 'joinedDate' | 'totalSpend'>) => void;
  updateVendor: (id: string, updates: Partial<Vendor>) => void;
  deleteVendor: (id: string) => void;
  // Purchase Order actions
  createPurchaseOrder: (input: CreatePOInput) => PurchaseOrder;
  respondToPurchaseOrder: (poId: string, decision: 'Accepted' | 'Rejected', note: string) => void;
  // Delivery actions
  updateDeliveryStatus: (
    poId: string,
    status: DeliveryStatus,
    carrier: string,
    trackingNumber: string,
    location: string,
    note: string
  ) => void;
  // GRN actions
  logGoodsReceipt: (input: LogGRNInput) => void;
  // Invoice & 3-Way Match actions
  submitVendorInvoice: (input: SubmitInvoiceInput) => void;
  reviewInvoice: (invoiceId: string, decision: 'Approved' | 'Rejected', reason?: string) => void;
  // Payment actions
  markPaymentPaid: (
    paymentId: string,
    method: PaymentRecord['method'],
    referenceCode: string
  ) => void;
}

const ProcurementContext = createContext<ProcurementContextValue | undefined>(undefined);

export const ProcurementProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());
  const [snapshot, setSnapshot] = useState<ProcurementSnapshot>(() => loadSnapshot());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveSnapshot(snapshot);
  }, [snapshot]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const login = useCallback(
    (role: UserRole, email: string, remember: boolean) => {
      const base = DEMO_USERS[role];
      const nextUser: AuthUser = {
        ...base,
        email: email.trim() || base.email,
      };
      setUser(nextUser);
      saveStoredUser(nextUser, remember);
      addToast({
        type: 'success',
        title: `Signed in as ${nextUser.name}`,
        description: `${role === 'buyer' ? 'Buyer Procurement Workspace' : 'Vendor Partner Portal'} loaded.`,
      });
    },
    [addToast]
  );

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      const nextUser = DEMO_USERS[role];
      setUser(nextUser);
      saveStoredUser(nextUser, true);
      addToast({
        type: 'info',
        title: `Switched to ${role === 'buyer' ? 'Buyer' : 'Vendor'} Portal`,
        description: `Viewing as ${nextUser.name} (${nextUser.organization}).`,
      });
    },
    [addToast]
  );

  const logout = useCallback(() => {
    setUser(null);
    saveStoredUser(null, false);
    addToast({
      type: 'info',
      title: 'Signed out',
      description: 'Your session has been closed securely.',
    });
  }, [addToast]);

  const resetDemoData = useCallback(() => {
    const fresh = clearSnapshotStorage();
    setSnapshot(fresh);
    addToast({
      type: 'info',
      title: 'Demo dataset restored',
      description: 'All vendors, purchase orders, invoices, and payments reset to defaults.',
    });
  }, [addToast]);

  const addVendor = useCallback(
    (vendorData: Omit<Vendor, 'id' | 'joinedDate' | 'totalSpend'>) => {
      const nextNum = 101 + snapshot.vendors.length + Math.floor(Math.random() * 10);
      const newVendor: Vendor = {
        ...vendorData,
        id: `VND-${nextNum}`,
        joinedDate: new Date().toISOString().slice(0, 10),
        totalSpend: 0,
      };
      setSnapshot((prev) => ({
        ...prev,
        vendors: [newVendor, ...prev.vendors],
      }));
      addToast({
        type: 'success',
        title: 'Vendor onboarded',
        description: `${newVendor.name} (${newVendor.id}) added to approved directory.`,
      });
    },
    [snapshot.vendors.length, addToast]
  );

  const updateVendor = useCallback(
    (id: string, updates: Partial<Vendor>) => {
      setSnapshot((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => (v.id === id ? { ...v, ...updates } : v)),
      }));
      addToast({
        type: 'success',
        title: 'Vendor profile updated',
        description: `Changes saved for ${updates.name || id}.`,
      });
    },
    [addToast]
  );

  const deleteVendor = useCallback(
    (id: string) => {
      const target = snapshot.vendors.find((v) => v.id === id);
      setSnapshot((prev) => ({
        ...prev,
        vendors: prev.vendors.filter((v) => v.id !== id),
      }));
      addToast({
        type: 'info',
        title: 'Vendor removed',
        description: `${target?.name || id} has been removed from active suppliers.`,
      });
    },
    [snapshot.vendors, addToast]
  );

  const createPurchaseOrder = useCallback(
    (input: CreatePOInput): PurchaseOrder => {
      const vendor = snapshot.vendors.find((v) => v.id === input.vendorId);
      const totalAmount = input.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      const nextId = `PO-2026-${409 + snapshot.purchaseOrders.length}`;
      const newPO: PurchaseOrder = {
        id: nextId,
        vendorId: input.vendorId,
        vendorName: vendor?.name || 'Selected Vendor',
        title: input.title,
        category: input.category,
        items: input.items,
        totalAmount,
        issueDate: new Date().toISOString().slice(0, 10),
        expectedDeliveryDate: input.expectedDeliveryDate,
        status: 'Pending Response',
        notes: input.notes,
      };
      setSnapshot((prev) => ({
        ...prev,
        purchaseOrders: [newPO, ...prev.purchaseOrders],
      }));
      addToast({
        type: 'success',
        title: `Purchase Order ${nextId} issued`,
        description: `Dispatched to ${newPO.vendorName} for response.`,
      });
      return newPO;
    },
    [snapshot.vendors, snapshot.purchaseOrders.length, addToast]
  );

  const respondToPurchaseOrder = useCallback(
    (poId: string, decision: 'Accepted' | 'Rejected', note: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setSnapshot((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === poId);
        const updatedPOs = prev.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                status: decision,
                vendorResponseNote: note,
                respondedAt: today,
              }
            : p
        );

        let updatedDeliveries = prev.deliveries;
        if (decision === 'Accepted' && po && !prev.deliveries.some((d) => d.poId === poId)) {
          const newDelivery: DeliveryRecord = {
            id: `DEL-${905 + prev.deliveries.length}`,
            poId,
            vendorId: po.vendorId,
            vendorName: po.vendorName,
            carrier: 'Apex Dedicated Fleet',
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
          updatedDeliveries = [newDelivery, ...prev.deliveries];
        }

        return {
          ...prev,
          purchaseOrders: updatedPOs,
          deliveries: updatedDeliveries,
        };
      });

      addToast({
        type: decision === 'Accepted' ? 'success' : 'info',
        title: `${poId} ${decision}`,
        description:
          decision === 'Accepted'
            ? 'Delivery schedule initialized and synced with Buyer portal.'
            : 'Rejection reason recorded and sent to Buyer.',
      });
    },
    [addToast]
  );

  const updateDeliveryStatus = useCallback(
    (
      poId: string,
      status: DeliveryStatus,
      carrier: string,
      trackingNumber: string,
      location: string,
      note: string
    ) => {
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const today = new Date().toISOString().slice(0, 10);

      setSnapshot((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === poId);
        const existing = prev.deliveries.find((d) => d.poId === poId);
        const milestone = { timestamp: nowStamp, location, note, status };

        let updatedDeliveries: DeliveryRecord[];
        if (existing) {
          updatedDeliveries = prev.deliveries.map((d) =>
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
          const newDelivery: DeliveryRecord = {
            id: `DEL-${905 + prev.deliveries.length}`,
            poId,
            vendorId: po?.vendorId || 'VND-101',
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
          updatedDeliveries = [newDelivery, ...prev.deliveries];
        }

        const updatedPOs = prev.purchaseOrders.map((p) => {
          if (p.id !== poId) return p;
          if (status === 'Delivered') return { ...p, status: 'Delivered' as const };
          if (status === 'In Transit' || status === 'Picked Up' || status === 'Out for Delivery') {
            return { ...p, status: 'In Transit' as const };
          }
          return p;
        });

        return {
          ...prev,
          deliveries: updatedDeliveries,
          purchaseOrders: updatedPOs,
        };
      });

      addToast({
        type: 'success',
        title: `Shipment updated for ${poId}`,
        description: `Status set to ${status} (${trackingNumber}).`,
      });
    },
    [addToast]
  );

  const logGoodsReceipt = useCallback(
    (input: LogGRNInput) => {
      const today = new Date().toISOString().slice(0, 10);
      setSnapshot((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === input.poId);
        if (!po) return prev;
        const orderedQty = po.items.reduce((sum, i) => sum + i.quantity, 0);
        const unitAverage = orderedQty > 0 ? po.totalAmount / orderedQty : po.totalAmount;
        const acceptedValue = Math.round(input.acceptedQty * unitAverage);
        const rejectedQty = Math.max(0, input.receivedQty - input.acceptedQty);

        const newGRN: GoodsReceipt = {
          id: `GRN-${306 + prev.grns.length}`,
          poId: po.id,
          vendorId: po.vendorId,
          vendorName: po.vendorName,
          receivedDate: today,
          inspectorName: input.inspectorName,
          orderedQty,
          receivedQty: input.receivedQty,
          acceptedQty: input.acceptedQty,
          rejectedQty,
          acceptedValue,
          inspectionStatus: input.inspectionStatus,
          notes: input.notes,
        };

        const updatedPOs = prev.purchaseOrders.map((p) =>
          p.id === po.id ? { ...p, status: 'Delivered' as const } : p
        );

        const updatedInvoices = prev.invoices.map((inv) => {
          if (inv.poId !== po.id) return inv;
          const matchStatus: MatchStatus =
            inv.billedAmount === acceptedValue && inv.poAmount === acceptedValue
              ? 'Matched'
              : 'Variance Detected';
          return {
            ...inv,
            grnId: newGRN.id,
            grnAmount: acceptedValue,
            matchStatus,
          };
        });

        return {
          ...prev,
          grns: [newGRN, ...prev.grns],
          purchaseOrders: updatedPOs,
          invoices: updatedInvoices,
        };
      });

      addToast({
        type: 'success',
        title: `Goods Receipt logged for ${input.poId}`,
        description: `Inspection marked as ${input.inspectionStatus}. 3-way match values synced.`,
      });
    },
    [addToast]
  );

  const submitVendorInvoice = useCallback(
    (input: SubmitInvoiceInput) => {
      const today = new Date().toISOString().slice(0, 10);
      setSnapshot((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === input.poId);
        const grn = prev.grns.find((g) => g.poId === input.poId);
        if (!po) return prev;

        const grnAmount = grn ? grn.acceptedValue : 0;
        let matchStatus: MatchStatus = 'Pending GRN';
        if (grn) {
          matchStatus =
            Math.abs(input.billedAmount - po.totalAmount) < 1 &&
            Math.abs(input.billedAmount - grnAmount) < 1
              ? 'Matched'
              : 'Variance Detected';
        }

        const newInvoice: Invoice = {
          id: `INV-${5013 + prev.invoices.length}`,
          invoiceNumber: input.invoiceNumber,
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

        return {
          ...prev,
          invoices: [newInvoice, ...prev.invoices],
        };
      });

      addToast({
        type: 'success',
        title: `Invoice ${input.invoiceNumber} submitted`,
        description: 'Sent to Buyer Accounts Payable for 3-way match verification.',
      });
    },
    [addToast]
  );

  const reviewInvoice = useCallback(
    (invoiceId: string, decision: 'Approved' | 'Rejected', reason?: string) => {
      setSnapshot((prev) => {
        const target = prev.invoices.find((i) => i.id === invoiceId);
        if (!target) return prev;

        const updatedInvoices = prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status: decision,
                rejectionReason: decision === 'Rejected' ? reason : undefined,
              }
            : inv
        );

        let updatedPayments = prev.payments;
        if (decision === 'Approved' && !prev.payments.some((p) => p.invoiceId === invoiceId)) {
          const newPayment: PaymentRecord = {
            id: `PAY-${705 + prev.payments.length}`,
            invoiceId: target.id,
            invoiceNumber: target.invoiceNumber,
            poId: target.poId,
            vendorId: target.vendorId,
            vendorName: target.vendorName,
            amount: target.billedAmount,
            dueDate: target.dueDate,
            method: 'ACH Transfer',
            referenceCode: `ACH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
            status: 'Scheduled',
          };
          updatedPayments = [newPayment, ...prev.payments];
        }

        return {
          ...prev,
          invoices: updatedInvoices,
          payments: updatedPayments,
        };
      });

      addToast({
        type: decision === 'Approved' ? 'success' : 'info',
        title: `Invoice ${decision}`,
        description:
          decision === 'Approved'
            ? 'Payment queued in Payment Management.'
            : 'Rejection feedback sent to vendor portal.',
      });
    },
    [addToast]
  );

  const markPaymentPaid = useCallback(
    (paymentId: string, method: PaymentRecord['method'], referenceCode: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setSnapshot((prev) => {
        const target = prev.payments.find((p) => p.id === paymentId);
        if (!target) return prev;

        const updatedPayments = prev.payments.map((p) =>
          p.id === paymentId
            ? { ...p, status: 'Paid' as const, paidDate: today, method, referenceCode }
            : p
        );
        const updatedInvoices = prev.invoices.map((inv) =>
          inv.id === target.invoiceId ? { ...inv, status: 'Paid' as const } : inv
        );
        const updatedPOs = prev.purchaseOrders.map((po) =>
          po.id === target.poId ? { ...po, status: 'Closed' as const } : po
        );

        return {
          ...prev,
          payments: updatedPayments,
          invoices: updatedInvoices,
          purchaseOrders: updatedPOs,
        };
      });

      addToast({
        type: 'success',
        title: 'Payment settled',
        description: `Reference ${referenceCode} recorded. Invoice and PO marked complete.`,
      });
    },
    [addToast]
  );

  return (
    <ProcurementContext.Provider
      value={{
        user,
        vendors: snapshot.vendors,
        purchaseOrders: snapshot.purchaseOrders,
        deliveries: snapshot.deliveries,
        grns: snapshot.grns,
        invoices: snapshot.invoices,
        payments: snapshot.payments,
        toasts,
        login,
        switchDemoRole,
        logout,
        resetDemoData,
        addToast,
        dismissToast,
        addVendor,
        updateVendor,
        deleteVendor,
        createPurchaseOrder,
        respondToPurchaseOrder,
        updateDeliveryStatus,
        logGoodsReceipt,
        submitVendorInvoice,
        reviewInvoice,
        markPaymentPaid,
      }}
    >
      {children}
    </ProcurementContext.Provider>
  );
};

export function useProcurement(): ProcurementContextValue {
  const ctx = useContext(ProcurementContext);
  if (!ctx) {
    throw new Error('useProcurement must be used within a ProcurementProvider');
  }
  return ctx;
}
