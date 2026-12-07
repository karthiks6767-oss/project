export type UserRole = 'buyer' | 'vendor';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  organization: string;
  avatar: string;
  vendorId?: string;
}

export type VendorStatus = 'Active' | 'Under Review' | 'Suspended';

export interface Vendor {
  id: string;
  name: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  paymentTerms: 'Net 15' | 'Net 30' | 'Net 45' | 'Net 60';
  bankAccountMasked: string;
  status: VendorStatus;
  onTimeRate: number;
  qualityScore: number;
  invoiceAccuracy: number;
  overallScore: number;
  totalSpend: number;
  joinedDate: string;
}

export type POStatus =
  | 'Pending Response'
  | 'Accepted'
  | 'Rejected'
  | 'In Transit'
  | 'Delivered'
  | 'Closed';

export interface POItem {
  id: string;
  sku: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  vendorId: string;
  vendorName: string;
  title: string;
  category: string;
  items: POItem[];
  totalAmount: number;
  issueDate: string;
  expectedDeliveryDate: string;
  status: POStatus;
  notes?: string;
  vendorResponseNote?: string;
  respondedAt?: string;
}

export type DeliveryStatus =
  | 'Scheduled'
  | 'Picked Up'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delayed';

export interface DeliveryMilestone {
  timestamp: string;
  location: string;
  note: string;
  status: DeliveryStatus;
}

export interface DeliveryRecord {
  id: string;
  poId: string;
  vendorId: string;
  vendorName: string;
  carrier: string;
  trackingNumber: string;
  dispatchDate: string;
  estimatedArrival: string;
  deliveredDate?: string;
  status: DeliveryStatus;
  delayReason?: string;
  milestones: DeliveryMilestone[];
}

export type InspectionStatus = 'Passed' | 'Partial' | 'Failed';

export interface GoodsReceipt {
  id: string;
  poId: string;
  vendorId: string;
  vendorName: string;
  receivedDate: string;
  inspectorName: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  acceptedValue: number;
  inspectionStatus: InspectionStatus;
  notes: string;
}

export type InvoiceStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Paid';

export type MatchStatus = 'Matched' | 'Variance Detected' | 'Pending GRN';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  poId: string;
  grnId?: string;
  vendorId: string;
  vendorName: string;
  submittedDate: string;
  dueDate: string;
  poAmount: number;
  grnAmount: number;
  billedAmount: number;
  taxAmount: number;
  matchStatus: MatchStatus;
  status: InvoiceStatus;
  rejectionReason?: string;
  notes?: string;
}

export type PaymentStatus = 'Scheduled' | 'Processing' | 'Paid' | 'Overdue';

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  poId: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  method: 'ACH Transfer' | 'Wire Transfer' | 'Corporate Card';
  referenceCode: string;
  status: PaymentStatus;
}

export interface MonthlyPerformancePoint {
  month: string;
  onTimeRate: number;
  qualityScore: number;
  invoiceAccuracy: number;
  spend: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
