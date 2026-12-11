package com.veridian.vpims.config;

import com.veridian.vpims.model.*;
import com.veridian.vpims.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    public static final List<String> BUYER_PERMISSIONS = List.of(
            "buyer:overview:view",
            "buyer:vendors:manage",
            "buyer:po:create",
            "buyer:deliveries:view",
            "buyer:grn:inspect",
            "buyer:performance:view",
            "buyer:invoices:review",
            "buyer:payments:release",
            "buyer:analytics:view"
    );

    public static final List<String> VENDOR_PERMISSIONS = List.of(
            "vendor:overview:view",
            "vendor:profile:edit",
            "vendor:po:view",
            "vendor:po:respond",
            "vendor:deliveries:update",
            "vendor:invoices:submit",
            "vendor:invoices:view",
            "vendor:payments:view",
            "vendor:performance:view"
    );

    private final VendorRepository vendorRepo;
    private final UserAccountRepository userRepo;
    private final PurchaseOrderRepository poRepo;
    private final DeliveryRepository deliveryRepo;
    private final GoodsReceiptRepository grnRepo;
    private final InvoiceRepository invoiceRepo;
    private final PaymentRepository paymentRepo;
    private final DealRatingRepository ratingRepo;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            VendorRepository vendorRepo,
            UserAccountRepository userRepo,
            PurchaseOrderRepository poRepo,
            DeliveryRepository deliveryRepo,
            GoodsReceiptRepository grnRepo,
            InvoiceRepository invoiceRepo,
            PaymentRepository paymentRepo,
            DealRatingRepository ratingRepo,
            PasswordEncoder passwordEncoder) {
        this.vendorRepo = vendorRepo;
        this.userRepo = userRepo;
        this.poRepo = poRepo;
        this.deliveryRepo = deliveryRepo;
        this.grnRepo = grnRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentRepo = paymentRepo;
        this.ratingRepo = ratingRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (vendorRepo.count() == 0) {
            seedVendors();
        }
        if (userRepo.count() == 0) {
            seedUsers();
        }
        if (poRepo.count() == 0) {
            seedPurchaseOrders();
        }
        if (deliveryRepo.count() == 0) {
            seedDeliveries();
        }
        if (grnRepo.count() == 0) {
            seedGoodsReceipts();
        }
        if (invoiceRepo.count() == 0) {
            seedInvoices();
        }
        if (paymentRepo.count() == 0) {
            seedPayments();
        }
        if (ratingRepo.count() == 0) {
            seedRatings();
        }
    }

    private void seedVendors() {
        List<Vendor> seeds = List.of(
                createVendor("V001", "ABC Suppliers Pvt Ltd", "ABC Suppliers", "Industrial & Logistics", "Arun Kumar",
                        "Bengaluru", "arun.kumar@abcsuppliers.in", "+91 80 4120 8801",
                        "Plot 42, Peenya Industrial Area, Bengaluru, KA 560058", "29AABCA1234F1Z5", "Net 30",
                        "•••• 4821 (HDFC Corporate)", "Active", 96, 98, 95, 95, 95, 96.1, 45000, "2025-04-12"),
                createVendor("V002", "Global Traders", "Global Traders", "Wholesale & Trading", "Rahul Sharma",
                        "Mysuru", "rahul.sharma@globaltraders.in", "+91 821 241 7720",
                        "18 Industrial Suburb, Hebbal, Mysuru, KA 570016", "29AABCG5678H1Z2", "Net 30",
                        "•••• 7310 (ICICI Business)", "Active", 91, 92, 90, 90, 95, 91.5, 0, "2025-05-18"),
                createVendor("V003", "Smart Industries", "Smart Industries", "Manufacturing & Assembly", "Priya N",
                        "Chennai", "priya.n@smartindustries.in", "+91 44 2815 4490",
                        "89 Ambattur Industrial Estate, Chennai, TN 600058", "33AABCS9012K1Z8", "Net 45",
                        "•••• 9024 (Axis Commercial)", "Active", 85, 85, 90, 80, 90, 86.0, 0, "2025-06-22"),
                createVendor("V004", "Techno Supplies", "Techno Supplies", "Hardware & Equipment", "Kiran R",
                        "Hyderabad", "kiran.r@technosupplies.in", "+91 40 2311 6624",
                        "304 HITEC Tech Park, Madhapur, Hyderabad, TS 500081", "36AABCT3456M1Z1", "Net 30",
                        "•••• 3194 (SBI Corporate)", "Active", 78, 70, 80, 75, 90, 76.5, 0, "2025-07-09"),
                createVendor("V005", "Prime Components", "Prime Components", "Precision Components", "Suresh M",
                        "Pune", "suresh.m@primecomponents.in", "+91 20 2712 9104",
                        "Sector 7, Bhosari MIDC, Pune, MH 411026", "27AABCP7890N1Z4", "Net 30",
                        "•••• 6642 (Kotak Treasury)", "Active", 94, 95, 96, 90, 95, 94.5, 75000, "2025-03-28"),
                createVendor("V006", "Star Enterprises", "Star Enterprises", "Packaging & Supply", "Naveen K",
                        "Bengaluru", "naveen.k@starenterprises.in", "+91 80 2658 3319",
                        "214 Bommasandra Industrial Area, Bengaluru, KA 560099", "29AABCS4321P1Z7", "Net 15",
                        "•••• 2089 (Canara Commercial)", "Active", 72, 70, 75, 70, 80, 72.5, 0, "2025-08-14"),
                createVendor("V007", "Reliable Distributors", "Reliable Distributors", "Logistics & Distribution", "Ajay S",
                        "Mumbai", "ajay.s@reliabledistributors.in", "+91 22 4091 5520",
                        "Unit 12, Bhiwandi Logistics Hub, Mumbai, MH 421302", "27AABCR6543Q1Z9", "Net 30",
                        "•••• 5518 (HDFC Commercial)", "Active", 88, 90, 85, 90, 85, 87.5, 0, "2025-09-05"),
                createVendor("V008", "Metro Solutions", "Metro Solutions", "Facilities & Services", "Deepak P",
                        "Kochi", "deepak.p@metrosolutions.in", "+91 484 241 1980",
                        "56 Infopark Phase II, Kakkanad, Kochi, KL 682042", "32AABCM8765R1Z3", "Net 45",
                        "•••• 1104 (Federal Business)", "Inactive", 65, 60, 70, 65, 70, 65.0, 0, "2025-10-19")
        );
        vendorRepo.saveAll(seeds);
    }

    private void seedUsers() {
        String buyerHash = passwordEncoder.encode("Buyer@2026");
        String vendorHash = passwordEncoder.encode("Vendor@2026");

        List<UserAccount> accounts = List.of(
                createUser("USR-BUYER-01", "Claire Bennett", "claire.bennett@veridian-corp.com", buyerHash,
                        "buyer", "VP of Strategic Procurement", "Veridian Global Holdings",
                        "/src/assets/images/avatar_buyer_lead_1796657144077.jpg", null, BUYER_PERMISSIONS),
                createUser("USR-BUYER-02", "Daniel Brooks", "ap.controller@veridian-corp.com", buyerHash,
                        "buyer", "Accounts Payable Controller", "Veridian Global Holdings",
                        "/src/assets/images/avatar_buyer_lead_1796657144077.jpg", null, BUYER_PERMISSIONS),
                createUser("USR-VENDOR-V001", "Arun Kumar", "arun.kumar@abcsuppliers.in", vendorHash,
                        "vendor", "Vendor Account Representative", "ABC Suppliers Pvt Ltd",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V001", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V002", "Rahul Sharma", "rahul.sharma@globaltraders.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Global Traders",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V002", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V003", "Priya N", "priya.n@smartindustries.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Smart Industries",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V003", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V004", "Kiran R", "kiran.r@technosupplies.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Techno Supplies",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V004", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V005", "Suresh M", "suresh.m@primecomponents.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Prime Components",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V005", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V006", "Naveen K", "naveen.k@starenterprises.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Star Enterprises",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V006", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V007", "Ajay S", "ajay.s@reliabledistributors.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Reliable Distributors",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V007", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-V008", "Deepak P", "deepak.p@metrosolutions.in", vendorHash,
                        "vendor", "Vendor Account Representative", "Metro Solutions",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "V008", VENDOR_PERMISSIONS)
        );
        userRepo.saveAll(accounts);
    }

    private void seedPurchaseOrders() {
        List<PurchaseOrder> orders = List.of(
                createPO("PO1024", "V001", "ABC Suppliers Pvt Ltd", "Industrial Fasteners & Safety Assemblies",
                        "Industrial & Logistics", 45000, "2026-12-01", "2026-12-08", "Delivered",
                        "Delivered on schedule to Bengaluru receiving dock.",
                        "ABC-101", "Industrial Fastener Lot", 100, 450),
                createPO("PO1025", "V002", "Global Traders", "Regional Packaging & Warehouse Bulk Supply",
                        "Wholesale & Trading", 32500, "2026-12-02", "2026-12-12", "Pending",
                        "Awaiting supplier dispatch confirmation.",
                        "GLB-204", "Bulk Warehouse Supply Batch", 50, 650),
                createPO("PO1026", "V003", "Smart Industries", "Precision Machined Enclosure Units",
                        "Manufacturing & Assembly", 68000, "2026-12-03", "2026-12-13", "In Transit",
                        "Shipped via Chennai-Bengaluru freight corridor.",
                        "SMT-308", "CNC Machined Enclosure Kit", 40, 1700),
                createPO("PO1027", "V004", "Techno Supplies", "Enterprise Barcode & Dock Terminal Kit",
                        "Hardware & Equipment", 21000, "2026-12-04", "2026-12-09", "Delayed",
                        "Carrier delay reported at Hyderabad hub.",
                        "TEC-410", "Warehouse RF Scanner Bundle", 15, 1400),
                createPO("PO1028", "V005", "Prime Components", "Automated Conveyor Sensor & Relay Modules",
                        "Precision Components", 75000, "2026-12-05", "2026-12-14", "Processing",
                        "QA pre-dispatch testing underway at Pune facility.",
                        "PRM-512", "Industrial Control Relay Module", 50, 1500),
                createPO("PO1029", "V006", "Star Enterprises", "Corrugated Export Cartons & Pallet Wraps",
                        "Packaging & Supply", 18500, "2026-12-06", "2026-12-11", "Pending",
                        "Pending vendor confirmation.",
                        "STR-602", "Heavy-Duty Export Pallet Pack", 100, 185),
                createPO("PO1030", "V007", "Reliable Distributors", "Cold-Chain Transit Thermal Containers",
                        "Logistics & Distribution", 52000, "2026-12-07", "2026-12-15", "Processing",
                        "Staging at Mumbai Bhiwandi hub.",
                        "REL-709", "Insulated Transit Container", 40, 1300),
                createPO("PO1031", "V001", "ABC Suppliers Pvt Ltd", "Q4 Safety Gear & Dock Maintenance Kits",
                        "Industrial & Logistics", 40000, "2026-12-08", "2026-12-16", "Pending",
                        "New purchase order awaiting vendor acceptance.",
                        "ABC-119", "Dock Safety Maintenance Kit", 40, 1000)
        );
        poRepo.saveAll(orders);
    }

    private void seedDeliveries() {
        Delivery d1 = new Delivery();
        d1.setId("DEL-1024");
        d1.setPoId("PO1024");
        d1.setVendorId("V001");
        d1.setVendorName("ABC Suppliers Pvt Ltd");
        d1.setCarrier("BlueDart Surface Freight");
        d1.setTrackingNumber("BD-8841024");
        d1.setDispatchDate("2026-12-03");
        d1.setEstimatedArrival("2026-12-08");
        d1.setDeliveredDate("2026-12-08");
        d1.setStatus("Delivered");
        d1.getMilestones().add(milestone("08-12-2026 14:20", "Bengaluru Central Dock",
                "Delivered in full and signed by warehouse QA", "Delivered"));

        Delivery d2 = new Delivery();
        d2.setId("DEL-1026");
        d2.setPoId("PO1026");
        d2.setVendorId("V003");
        d2.setVendorName("Smart Industries");
        d2.setCarrier("Delhivery Freight Express");
        d2.setTrackingNumber("DL-7721026");
        d2.setDispatchDate("2026-12-05");
        d2.setEstimatedArrival("2026-12-13");
        d2.setStatus("In Transit");
        d2.getMilestones().add(milestone("09-12-2026 11:10", "Hosur Highway Transit Hub",
                "Cleared regional checkpoint, en route to destination", "In Transit"));

        Delivery d3 = new Delivery();
        d3.setId("DEL-1027");
        d3.setPoId("PO1027");
        d3.setVendorId("V004");
        d3.setVendorName("Techno Supplies");
        d3.setCarrier("Safexpress Cargo");
        d3.setTrackingNumber("SX-5501027");
        d3.setDispatchDate("2026-12-05");
        d3.setEstimatedArrival("2026-12-09");
        d3.setStatus("Delayed");
        d3.setDelayReason("Line-haul customs inspection delay at Hyderabad hub");
        d3.getMilestones().add(milestone("09-12-2026 17:45", "Hyderabad Shamshabad Hub",
                "Carrier weather & inspection hold; revised ETA pending", "Delayed"));

        deliveryRepo.saveAll(List.of(d1, d2, d3));
    }

    private void seedGoodsReceipts() {
        GoodsReceipt g1 = new GoodsReceipt();
        g1.setId("GRN-1024");
        g1.setPoId("PO1024");
        g1.setVendorId("V001");
        g1.setVendorName("ABC Suppliers Pvt Ltd");
        g1.setReceivedDate("2026-12-08");
        g1.setInspectorName("Vikram Rao");
        g1.setOrderedQty(100);
        g1.setReceivedQty(100);
        g1.setAcceptedQty(100);
        g1.setRejectedQty(0);
        g1.setAcceptedValue(45000);
        g1.setInspectionStatus("Passed");
        g1.setNotes("Full batch inspected with zero defects.");

        GoodsReceipt g2 = new GoodsReceipt();
        g2.setId("GRN-1028");
        g2.setPoId("PO1028");
        g2.setVendorId("V005");
        g2.setVendorName("Prime Components");
        g2.setReceivedDate("2026-12-10");
        g2.setInspectorName("Vikram Rao");
        g2.setOrderedQty(50);
        g2.setReceivedQty(50);
        g2.setAcceptedQty(50);
        g2.setRejectedQty(0);
        g2.setAcceptedValue(75000);
        g2.setInspectionStatus("Passed");
        g2.setNotes("Pre-certified QA inspection cleared.");

        grnRepo.saveAll(List.of(g1, g2));
    }

    private void seedInvoices() {
        List<Invoice> invoices = List.of(
                createInvoice("INV501", "PO1024", "GRN-1024", "V001", "ABC Suppliers Pvt Ltd",
                        "2026-12-08", "2026-12-10", 45000, 45000, 45000, "Matched", "Approved",
                        "3-way match verified against PO1024 and GRN-1024.", null),
                createInvoice("INV502", "PO1025", null, "V002", "Global Traders",
                        "2026-12-09", "2027-01-08", 32500, 0, 32500, "Pending GRN", "Pending",
                        "Awaiting goods receipt verification.", null),
                createInvoice("INV503", "PO1026", null, "V003", "Smart Industries",
                        "2026-12-09", "2027-01-23", 68000, 0, 68000, "Pending GRN", "Under Review",
                        "In transit shipment; under AP pre-audit review.", null),
                createInvoice("INV504", "PO1027", null, "V004", "Techno Supplies",
                        "2026-12-10", "2026-12-10", 21000, 0, 21000, "Pending GRN", "Overdue",
                        "Payment blocked pending delayed delivery resolution.", null),
                createInvoice("INV505", "PO1028", "GRN-1028", "V005", "Prime Components",
                        "2026-12-10", "2026-12-11", 75000, 75000, 75000, "Matched", "Approved",
                        "Clean 3-way match verified.", null),
                createInvoice("INV506", "PO1029", null, "V006", "Star Enterprises",
                        "2026-12-11", "2026-12-26", 18500, 0, 18500, "Variance Detected", "Rejected",
                        "Billed before order fulfillment.",
                        "Order PO1029 is still Pending confirmation; goods have not been dispatched."),
                createInvoice("INV507", "PO1030", null, "V007", "Reliable Distributors",
                        "2026-12-11", "2027-01-10", 52000, 0, 52000, "Pending GRN", "Pending",
                        "Pending warehouse receipt verification.", null)
        );
        invoiceRepo.saveAll(invoices);
    }

    private void seedPayments() {
        List<Payment> payments = List.of(
                createPayment("PAY201", "INV501", "PO1024", "V001", "ABC Suppliers Pvt Ltd",
                        45000, "2026-12-10", "2026-12-10", "NEFT / RTGS", "UTR-2026-5011", "Paid"),
                createPayment("PAY202", "INV502", "PO1025", "V002", "Global Traders",
                        0, "2027-01-08", null, "NEFT / RTGS", "PENDING-502", "Pending"),
                createPayment("PAY203", "INV503", "PO1026", "V003", "Smart Industries",
                        0, "2027-01-23", null, "NEFT / RTGS", "PENDING-503", "Pending"),
                createPayment("PAY204", "INV504", "PO1027", "V004", "Techno Supplies",
                        0, "2026-12-10", null, "NEFT / RTGS", "HOLD-504", "Overdue"),
                createPayment("PAY205", "INV505", "PO1028", "V005", "Prime Components",
                        75000, "2026-12-11", "2026-12-11", "RTGS Wire", "UTR-2026-5055", "Paid"),
                createPayment("PAY206", "INV506", "PO1029", "V006", "Star Enterprises",
                        0, "2026-12-26", null, "NEFT / RTGS", "REJ-506", "Rejected"),
                createPayment("PAY207", "INV507", "PO1030", "V007", "Reliable Distributors",
                        0, "2027-01-10", null, "NEFT / RTGS", "PENDING-507", "Pending")
        );
        paymentRepo.saveAll(payments);
    }

    private void seedRatings() {
        DealRating r = new DealRating();
        r.setId("RAT-101");
        r.setPoId("PO1024");
        r.setPoTitle("Industrial Fasteners & Safety Assemblies");
        r.setVendorId("V001");
        r.setVendorName("ABC Suppliers Pvt Ltd");
        r.setDealValue(45000);
        r.setCompletedDate("2026-12-08");
        r.setRatedDate("2026-12-09");
        r.setRatedBy("Claire Bennett");
        r.setOverallRating(4.8);
        r.setDeliveryRating(5);
        r.setQualityRating(5);
        r.setCommunicationRating(5);
        r.setPricingRating(4);
        r.setWouldRehire(true);
        r.setComment("Zero defects on GRN-1024 and delivered right on target date.");
        ratingRepo.save(r);
    }

    private Vendor createVendor(
            String id, String name, String shortName, String category, String contactName, String location,
            String email, String phone, String address, String taxId, String terms, String bankMasked,
            String status, int rating, int onTime, int quality, int fulfilment, int invoiceAcc,
            double overall, double totalSpend, String joinedDate) {
        Vendor v = new Vendor();
        v.setId(id);
        v.setName(name);
        v.setShortName(shortName);
        v.setCategory(category);
        v.setContactName(contactName);
        v.setLocation(location);
        v.setEmail(email);
        v.setPhone(phone);
        v.setAddress(address);
        v.setTaxId(taxId);
        v.setPaymentTerms(terms);
        v.setBankAccountMasked(bankMasked);
        v.setStatus(status);
        v.setRating(rating);
        v.setOnTimeRate(onTime);
        v.setQualityScore(quality);
        v.setFulfilmentRate(fulfilment);
        v.setInvoiceAccuracy(invoiceAcc);
        v.setOverallScore(overall);
        v.setTotalSpend(totalSpend);
        v.setJoinedDate(joinedDate);
        return v;
    }

    private PurchaseOrder createPO(
            String id, String vendorId, String vendorName, String title, String category,
            double totalAmount, String issueDate, String expectedDate, String status, String notes,
            String sku, String desc, int qty, double unitPrice) {
        PurchaseOrder po = new PurchaseOrder();
        po.setId(id);
        po.setVendorId(vendorId);
        po.setVendorName(vendorName);
        po.setTitle(title);
        po.setCategory(category);
        po.setTotalAmount(totalAmount);
        po.setIssueDate(issueDate);
        po.setExpectedDeliveryDate(expectedDate);
        po.setStatus(status);
        po.setNotes(notes);
        PurchaseOrderItem item = new PurchaseOrderItem();
        item.setSku(sku);
        item.setDescription(desc);
        item.setQuantity(qty);
        item.setUnitPrice(unitPrice);
        po.getItems().add(item);
        return po;
    }

    private DeliveryMilestone milestone(String timestamp, String location, String note, String status) {
        DeliveryMilestone m = new DeliveryMilestone();
        m.setTimestamp(timestamp);
        m.setLocation(location);
        m.setNote(note);
        m.setStatus(status);
        return m;
    }

    private Invoice createInvoice(
            String id, String poId, String grnId, String vendorId, String vendorName,
            String submittedDate, String dueDate, double poAmount, double grnAmount, double billedAmount,
            String matchStatus, String status, String notes, String rejectionReason) {
        Invoice inv = new Invoice();
        inv.setId(id);
        inv.setInvoiceNumber(id);
        inv.setPoId(poId);
        inv.setGrnId(grnId);
        inv.setVendorId(vendorId);
        inv.setVendorName(vendorName);
        inv.setSubmittedDate(submittedDate);
        inv.setDueDate(dueDate);
        inv.setPoAmount(poAmount);
        inv.setGrnAmount(grnAmount);
        inv.setBilledAmount(billedAmount);
        inv.setTaxAmount(0);
        inv.setMatchStatus(matchStatus);
        inv.setStatus(status);
        inv.setNotes(notes);
        inv.setRejectionReason(rejectionReason);
        return inv;
    }

    private Payment createPayment(
            String id, String invoiceId, String poId, String vendorId, String vendorName,
            double amount, String dueDate, String paidDate, String method, String referenceCode, String status) {
        Payment p = new Payment();
        p.setId(id);
        p.setInvoiceId(invoiceId);
        p.setInvoiceNumber(invoiceId);
        p.setPoId(poId);
        p.setVendorId(vendorId);
        p.setVendorName(vendorName);
        p.setAmount(amount);
        p.setDueDate(dueDate);
        p.setPaidDate(paidDate);
        p.setMethod(method);
        p.setReferenceCode(referenceCode);
        p.setStatus(status);
        return p;
    }

    private UserAccount createUser(
            String id, String name, String email, String passwordHash, String role,
            String title, String org, String avatar, String vendorId, List<String> permissions) {
        UserAccount u = new UserAccount();
        u.setId(id);
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordHash);
        u.setRole(role);
        u.setTitle(title);
        u.setOrganization(org);
        u.setAvatar(avatar);
        u.setVendorId(vendorId);
        u.setPermissions(permissions);
        return u;
    }
}
