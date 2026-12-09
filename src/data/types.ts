export type UserRole = 'buyer' | 'vendor';

export type Permission =
  | 'buyer:overview:view'
  | 'buyer:vendors:manage'
  | 'buyer:po:create'
  | 'buyer:deliveries:view'
  | 'buyer:grn:inspect'
  | 'buyer:performance:view'
  | 'buyer:invoices:review'
  | 'buyer:payments:release'
  | 'buyer:analytics:view'
  | 'vendor:overview:view'
  | 'vendor:profile:edit'
  | 'vendor:po:view'
  | 'vendor:po:respond'
  | 'vendor:deliveries:update'
  | 'vendor:invoices:submit'
  | 'vendor:invoices:view'
  | 'vendor:payments:view'
  | 'vendor:performance:view';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  organization: string;
  avatar: string;
  vendorId?: string;
  permissions: Permission[];
  token: string;
  expiresAt: number;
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

export interface PriorClientDelivery {
  id: string;
  clientCompany: string;
  industry: string;
  contractTitle: string;
  deliveryDate: string;
  contractValue: number;
  onTimeDelivered: boolean;
  daysVariance: number;
  qualityRating: number;
  outcome: 'Verified On-Time' | 'Minor Delay' | 'Quality Escalation';
  clientFeedback: string;
}

export interface VendorBackgroundProfile {
  vendorId: string;
  vendorName: string;
  category: string;
  relationshipStage: 'Approved Partner' | 'Under Review' | 'Pre-Evaluation Candidate';
  yearsInOperation: number;
  certifications: string[];
  riskTier: 'Low Risk' | 'Moderate Risk' | 'Elevated Risk';
  priceCompetitivenessScore: number;
  avgPriceVsMarket: string;
  volumeDiscountTier: string;
  paymentTerms: string;
  onTimeRate: number;
  qualityScore: number;
  invoiceAccuracy: number;
  overallScore: number;
  avgLeadTimeDays: number;
  defectRatePercent: number;
  warrantyCoverage: string;
  keyBenefits: string[];
  tradeOffs: string[];
  priorDeliveries: PriorClientDelivery[];
}

export interface DealRating {
  id: string;
  poId: string;
  poTitle: string;
  vendorId: string;
  vendorName: string;
  dealValue: number;
  completedDate: string;
  ratedDate: string;
  ratedBy: string;
  overallRating: number;
  deliveryRating: number;
  qualityRating: number;
  communicationRating: number;
  pricingRating: number;
  wouldRehire: boolean;
  comment: string;
}


