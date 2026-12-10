package com.veridian.vpims.config;

import com.veridian.vpims.model.UserAccount;
import com.veridian.vpims.model.Vendor;
import com.veridian.vpims.repository.UserAccountRepository;
import com.veridian.vpims.repository.VendorRepository;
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
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            VendorRepository vendorRepo,
            UserAccountRepository userRepo,
            PasswordEncoder passwordEncoder) {
        this.vendorRepo = vendorRepo;
        this.userRepo = userRepo;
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
    }

    private void seedVendors() {
        List<Vendor> seeds = List.of(
                createVendor("VND-101", "Apex Precision Logistics", "Logistics & Freight", "Marcus Chen",
                        "marcus.chen@apexlogistics.com", "+1 (312) 555-0148",
                        "450 West Industrial Pkwy, Chicago, IL 60607", "36-4829104", "Net 30",
                        "•••• 4821 (JPMorgan Commercial)", "Active", 97, 95, 96, 96, "2025-03-14"),
                createVendor("VND-102", "Vertex Hardware Systems", "Hardware & Equipment", "Elena Rostova",
                        "elena.rostova@vertexhw.com", "+1 (512) 555-0192",
                        "890 Silicon Hills Blvd, Austin, TX 78701", "74-3910482", "Net 45",
                        "•••• 7310 (Bank of America Corp)", "Active", 92, 96, 91, 93, "2025-05-02"),
                createVendor("VND-103", "Nimbus Cloud Infrastructure", "IT & Cloud Services", "David Patel",
                        "david.patel@nimbuscloud.io", "+1 (415) 555-0174",
                        "215 Mission St, Suite 900, San Francisco, CA 94105", "94-6281930", "Net 30",
                        "•••• 9024 (Silicon Commercial)", "Active", 96, 94, 95, 95, "2025-06-19"),
                createVendor("VND-104", "Kestrel Packaging & Supply", "Packaging & Supply", "Hannah Brooks",
                        "hannah.brooks@kestrelpack.com", "+1 (614) 555-0163",
                        "1220 Alum Creek Dr, Columbus, OH 43209", "31-7740219", "Net 15",
                        "•••• 3194 (Huntington Treasury)", "Active", 88, 90, 89, 89, "2025-08-11"),
                createVendor("VND-105", "Aegis Facilities Group", "Facilities Management", "Omar Al-Mansoor",
                        "omar@aegisfacilities.com", "+1 (404) 555-0137",
                        "780 Peachtree Center Ave, Atlanta, GA 30308", "58-9104721", "Net 30",
                        "•••• 6642 (Truist Business)", "Under Review", 83, 86, 84, 84, "2025-10-04"),
                createVendor("VND-106", "BrightLine Workplace Co.", "Workplace & Supplies", "Sofia Alvarez",
                        "sofia.alvarez@brightlineco.com", "+1 (206) 555-0185",
                        "310 Westlake Ave N, Seattle, WA 98109", "91-5538204", "Net 30",
                        "•••• 2158 (Wells Fargo Commercial)", "Active", 93, 91, 94, 93, "2025-11-22")
        );
        vendorRepo.saveAll(seeds);
    }

    private void seedUsers() {
        String buyerHash = passwordEncoder.encode("Buyer@2026");
        String vendorHash = passwordEncoder.encode("Vendor@2026");

        List<UserAccount> accounts = List.of(
                createUser("USR-BUYER-01", "Claire Bennett", "claire.bennett@veridian-corp.com", buyerHash,
                        "buyer", "VP of Procurement & AP", "Veridian Global Holdings",
                        "/src/assets/images/avatar_buyer_lead_1796657144077.jpg", null, BUYER_PERMISSIONS),
                createUser("USR-BUYER-02", "Daniel Brooks", "ap.audit@veridian-corp.com", buyerHash,
                        "buyer", "Accounts Payable Lead", "Veridian Global Holdings",
                        "/src/assets/images/avatar_buyer_lead_1796657144077.jpg", null, BUYER_PERMISSIONS),
                createUser("USR-VENDOR-101", "Marcus Chen", "marcus.chen@apexlogistics.com", vendorHash,
                        "vendor", "Vendor Account Director", "Apex Precision Logistics",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-101", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-102", "Elena Rostova", "elena.rostova@vertexhw.com", vendorHash,
                        "vendor", "Key Account Manager", "Vertex Hardware Systems",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-102", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-103", "David Patel", "david.patel@nimbuscloud.io", vendorHash,
                        "vendor", "Enterprise Solutions Lead", "Nimbus Cloud Infrastructure",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-103", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-104", "Hannah Brooks", "hannah.brooks@kestrelpack.com", vendorHash,
                        "vendor", "Regional Fulfillment Lead", "Kestrel Packaging & Supply",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-104", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-105", "Omar Al-Mansoor", "omar@aegisfacilities.com", vendorHash,
                        "vendor", "Facilities Operations Director", "Aegis Facilities Group",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-105", VENDOR_PERMISSIONS),
                createUser("USR-VENDOR-106", "Sofia Alvarez", "sofia.alvarez@brightlineco.com", vendorHash,
                        "vendor", "Enterprise Accounts Manager", "BrightLine Workplace Co.",
                        "/src/assets/images/avatar_vendor_rep_1796657144788.jpg", "VND-106", VENDOR_PERMISSIONS)
        );
        userRepo.saveAll(accounts);
    }

    private Vendor createVendor(
            String id, String name, String category, String contactName, String email,
            String phone, String address, String taxId, String terms, String bankMasked,
            String status, int onTime, int quality, int invoiceAcc, int overall, String joinedDate) {
        Vendor v = new Vendor();
        v.setId(id);
        v.setName(name);
        v.setCategory(category);
        v.setContactName(contactName);
        v.setEmail(email);
        v.setPhone(phone);
        v.setAddress(address);
        v.setTaxId(taxId);
        v.setPaymentTerms(terms);
        v.setBankAccountMasked(bankMasked);
        v.setStatus(status);
        v.setOnTimeRate(onTime);
        v.setQualityScore(quality);
        v.setInvoiceAccuracy(invoiceAcc);
        v.setOverallScore(overall);
        v.setTotalSpend(0);
        v.setJoinedDate(joinedDate);
        return v;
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
