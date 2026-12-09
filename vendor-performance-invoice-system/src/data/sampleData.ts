import {
  DealRating,
  DeliveryRecord,
  GoodsReceipt,
  Invoice,
  MonthlyPerformancePoint,
  PaymentRecord,
  PurchaseOrder,
  Vendor,
  VendorBackgroundProfile,
} from './types';

export const INITIAL_VENDORS: Vendor[] = [
  {
    id: 'VND-101',
    name: 'Apex Precision Logistics',
    category: 'Logistics & Freight',
    contactName: 'Marcus Chen',
    email: 'marcus.chen@apexlogistics.com',
    phone: '+1 (312) 555-0148',
    address: '450 West Industrial Pkwy, Chicago, IL 60607',
    taxId: '36-4829104',
    paymentTerms: 'Net 30',
    bankAccountMasked: '•••• 4821 (JPMorgan Commercial)',
    status: 'Active',
    onTimeRate: 97,
    qualityScore: 95,
    invoiceAccuracy: 96,
    overallScore: 96,
    totalSpend: 0,
    joinedDate: '2025-03-14',
  },
  {
    id: 'VND-102',
    name: 'Vertex Hardware Systems',
    category: 'Hardware & Equipment',
    contactName: 'Elena Rostova',
    email: 'elena.rostova@vertexhw.com',
    phone: '+1 (512) 555-0192',
    address: '890 Silicon Hills Blvd, Austin, TX 78701',
    taxId: '74-3910482',
    paymentTerms: 'Net 45',
    bankAccountMasked: '•••• 7310 (Bank of America Corp)',
    status: 'Active',
    onTimeRate: 92,
    qualityScore: 96,
    invoiceAccuracy: 91,
    overallScore: 93,
    totalSpend: 0,
    joinedDate: '2025-05-02',
  },
  {
    id: 'VND-103',
    name: 'Nimbus Cloud Infrastructure',
    category: 'IT & Cloud Services',
    contactName: 'David Patel',
    email: 'david.patel@nimbuscloud.io',
    phone: '+1 (415) 555-0174',
    address: '215 Mission St, Suite 900, San Francisco, CA 94105',
    taxId: '94-6281930',
    paymentTerms: 'Net 30',
    bankAccountMasked: '•••• 9024 (Silicon Commercial)',
    status: 'Active',
    onTimeRate: 96,
    qualityScore: 94,
    invoiceAccuracy: 95,
    overallScore: 95,
    totalSpend: 0,
    joinedDate: '2025-06-19',
  },
  {
    id: 'VND-104',
    name: 'Kestrel Packaging & Supply',
    category: 'Packaging & Supply',
    contactName: 'Hannah Brooks',
    email: 'hannah.brooks@kestrelpack.com',
    phone: '+1 (614) 555-0163',
    address: '1220 Alum Creek Dr, Columbus, OH 43209',
    taxId: '31-7740219',
    paymentTerms: 'Net 15',
    bankAccountMasked: '•••• 3194 (Huntington Treasury)',
    status: 'Active',
    onTimeRate: 88,
    qualityScore: 90,
    invoiceAccuracy: 89,
    overallScore: 89,
    totalSpend: 0,
    joinedDate: '2025-08-11',
  },
  {
    id: 'VND-105',
    name: 'Aegis Facilities Group',
    category: 'Facilities Management',
    contactName: 'Omar Al-Mansoor',
    email: 'omar@aegisfacilities.com',
    phone: '+1 (404) 555-0137',
    address: '780 Peachtree Center Ave, Atlanta, GA 30308',
    taxId: '58-9104721',
    paymentTerms: 'Net 30',
    bankAccountMasked: '•••• 6642 (Truist Business)',
    status: 'Under Review',
    onTimeRate: 83,
    qualityScore: 86,
    invoiceAccuracy: 83,
    overallScore: 84,
    totalSpend: 0,
    joinedDate: '2025-11-04',
  },
  {
    id: 'VND-106',
    name: 'BrightLine Workplace Co.',
    category: 'Workplace & Supplies',
    contactName: 'Sofia Alvarez',
    email: 'sofia.alvarez@brightlineco.com',
    phone: '+1 (303) 555-0185',
    address: '1640 Blake St, Suite 400, Denver, CO 80202',
    taxId: '84-5120943',
    paymentTerms: 'Net 60',
    bankAccountMasked: '•••• 2089 (Wells Fargo Commercial)',
    status: 'Active',
    onTimeRate: 91,
    qualityScore: 92,
    invoiceAccuracy: 90,
    overallScore: 91,
    totalSpend: 0,
    joinedDate: '2025-09-22',
  },
];

export const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [];

export const INITIAL_DELIVERIES: DeliveryRecord[] = [];

export const INITIAL_GRNS: GoodsReceipt[] = [];

export const INITIAL_INVOICES: Invoice[] = [];

export const INITIAL_PAYMENTS: PaymentRecord[] = [];

export const INITIAL_DEAL_RATINGS: DealRating[] = [];

export const MONTHLY_PERFORMANCE_SERIES: MonthlyPerformancePoint[] = [];

export const VENDOR_PORTAL_MONTHLY_SERIES: MonthlyPerformancePoint[] = [];

export const VENDOR_BACKGROUND_PROFILES: VendorBackgroundProfile[] = [];
