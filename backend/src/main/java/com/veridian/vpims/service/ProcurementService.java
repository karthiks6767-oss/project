package com.veridian.vpims.service;

import com.veridian.vpims.config.DataSeeder;
import com.veridian.vpims.model.*;
import com.veridian.vpims.repository.*;
import com.veridian.vpims.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ProcurementService {
    private final UserAccountRepository userRepo;
    private final VendorRepository vendorRepo;
    private final PurchaseOrderRepository poRepo;
    private final DeliveryRepository deliveryRepo;
    private final GoodsReceiptRepository grnRepo;
    private final InvoiceRepository invoiceRepo;
    private final PaymentRepository paymentRepo;
    private final DealRatingRepository ratingRepo;
    private final VendorComparisonProfileRepository comparisonRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ProcurementService(
            UserAccountRepository userRepo,
            VendorRepository vendorRepo,
            PurchaseOrderRepository poRepo,
            DeliveryRepository deliveryRepo,
            GoodsReceiptRepository grnRepo,
            InvoiceRepository invoiceRepo,
            PaymentRepository paymentRepo,
            DealRatingRepository ratingRepo,
            VendorComparisonProfileRepository comparisonRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepo = userRepo;
        this.vendorRepo = vendorRepo;
        this.poRepo = poRepo;
        this.deliveryRepo = deliveryRepo;
        this.grnRepo = grnRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentRepo = paymentRepo;
        this.ratingRepo = ratingRepo;
        this.comparisonRepo = comparisonRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public Map<String, Object> login(String selectedRole, String email, String password) {
        UserAccount account = userRepo.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Unauthorized: No registered Buyer or Vendor account matches this email address."));

        if (!passwordEncoder.matches(password, account.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Authentication failed: Incorrect password for this corporate account.");
        }

        if (!account.getRole().equalsIgnoreCase(selectedRole)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Role authorization denied for the selected portal.");
        }

        String token = jwtService.generateToken(
                account.getId(), account.getEmail(), account.getRole(),
                account.getVendorId(), account.getPermissions());

        return buildAuthPayload(account, token);
    }

    @Transactional
    public Map<String, Object> registerVendor(Map<String, String> input) {
        String email = input.getOrDefault("email", "").trim().toLowerCase();
        if (userRepo.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email address already exists. Please sign in instead.");
        }

        int maxNum = vendorRepo.findAll().stream()
                .mapToInt(v -> {
                    try {
                        return Integer.parseInt(v.getId().replaceAll("[^0-9]", ""));
                    } catch (Exception e) {
                        return 8;
                    }
                })
                .max()
                .orElse(8);
        String nextVendorId = String.format("V%03d", Math.max(9, maxNum + 1));
        String today = LocalDate.now().toString();
        String companyName = input.getOrDefault("companyName", "").trim();

        Vendor vendor = new Vendor();
        vendor.setId(nextVendorId);
        vendor.setName(companyName);
        vendor.setShortName(companyName);
        vendor.setCategory(input.getOrDefault("category", "Industrial & Logistics"));
        vendor.setContactName(input.getOrDefault("contactName", "").trim());
        vendor.setLocation(input.getOrDefault("location", "Bengaluru").trim());
        vendor.setEmail(email);
        vendor.setPhone(input.getOrDefault("phone", "").trim());
        vendor.setAddress(input.getOrDefault("address", "").trim());
        String taxId = input.getOrDefault("taxId", "").trim();
        vendor.setTaxId(taxId.isEmpty() ? "Pending GSTIN" : taxId);
        vendor.setPaymentTerms(input.getOrDefault("paymentTerms", "Net 30"));
        vendor.setBankAccountMasked("•••• 0000 (Pending Setup)");
        vendor.setStatus("Under Review");
        vendor.setJoinedDate(today);
        vendorRepo.save(vendor);

        UserAccount account = new UserAccount();
        account.setId("USR-VENDOR-" + nextVendorId);
        account.setName(vendor.getContactName());
        account.setEmail(email);
        account.setPasswordHash(passwordEncoder.encode(input.getOrDefault("password", "")));
        account.setRole("vendor");
        account.setTitle("Vendor Account Representative");
        account.setOrganization(vendor.getName());
        account.setAvatar("/src/assets/images/avatar_vendor_rep_1796657144788.jpg");
        account.setVendorId(nextVendorId);
        account.setPermissions(DataSeeder.VENDOR_PERMISSIONS);
        userRepo.save(account);

        String token = jwtService.generateToken(
                account.getId(), account.getEmail(), account.getRole(),
                account.getVendorId(), account.getPermissions());

        Map<String, Object> response = new LinkedHashMap<>(buildAuthPayload(account, token));
        response.put("vendor", vendor);
        return response;
    }

    private Map<String, Object> buildAuthPayload(UserAccount account, String token) {
        Map<String, Object> userMap = new LinkedHashMap<>();
        userMap.put("id", account.getId());
        userMap.put("name", account.getName());
        userMap.put("email", account.getEmail());
        userMap.put("role", account.getRole());
        userMap.put("title", account.getTitle());
        userMap.put("organization", account.getOrganization());
        userMap.put("avatar", account.getAvatar());
        userMap.put("vendorId", account.getVendorId());
        userMap.put("permissions", account.getPermissions());
        userMap.put("token", token);
        userMap.put("expiresAt", System.currentTimeMillis() + jwtService.getExpirationMs());
        return userMap;
    }

    public List<Vendor> listVendors() { return vendorRepo.findAll(); }

    @Transactional
    public Vendor updateVendor(String id, Vendor updates) {
        Vendor vendor = vendorRepo.findById(id).orElseGet(() -> {
            Vendor v = new Vendor();
            v.setId(id);
            v.setJoinedDate(LocalDate.now().toString());
            return v;
        });
        if (updates.getName() != null) {
            vendor.setName(updates.getName());
            vendor.setShortName(updates.getShortName() != null ? updates.getShortName() : updates.getName());
        }
        if (updates.getCategory() != null) vendor.setCategory(updates.getCategory());
        if (updates.getContactName() != null) vendor.setContactName(updates.getContactName());
        if (updates.getLocation() != null) vendor.setLocation(updates.getLocation());
        if (updates.getEmail() != null) vendor.setEmail(updates.getEmail());
        if (updates.getPhone() != null) vendor.setPhone(updates.getPhone());
        if (updates.getAddress() != null) vendor.setAddress(updates.getAddress());
        if (updates.getTaxId() != null) vendor.setTaxId(updates.getTaxId());
        if (updates.getPaymentTerms() != null) vendor.setPaymentTerms(updates.getPaymentTerms());
        if (updates.getBankAccountMasked() != null) vendor.setBankAccountMasked(updates.getBankAccountMasked());
        if (updates.getStatus() != null) vendor.setStatus(updates.getStatus());
        return vendorRepo.save(vendor);
    }

    public void deleteVendor(String id) { vendorRepo.deleteById(id); }

    public List<PurchaseOrder> listPurchaseOrders() { return poRepo.findAll(); }

    @Transactional
    public PurchaseOrder createPurchaseOrder(PurchaseOrder input) {
        Vendor vendor = vendorRepo.findById(input.getVendorId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));
        double total = input.getItems().stream()
                .mapToDouble(item -> item.getQuantity() * item.getUnitPrice())
                .sum();
        int maxPo = poRepo.findAll().stream()
                .mapToInt(po -> {
                    try {
                        return Integer.parseInt(po.getId().replaceAll("[^0-9]", ""));
                    } catch (Exception e) {
                        return 1031;
                    }
                })
                .max()
                .orElse(1031);
        String nextId = "PO" + Math.max(1032, maxPo + 1);
        input.setId(nextId);
        input.setVendorName(vendor.getName());
        input.setTotalAmount(total);
        input.setIssueDate(LocalDate.now().toString());
        input.setStatus("Pending");
        return poRepo.save(input);
    }

    @Transactional
    public PurchaseOrder respondToPurchaseOrder(String poId, String decision, String note) {
        PurchaseOrder po = poRepo.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        String today = LocalDate.now().toString();
        String mappedStatus = "Accepted".equals(decision) ? "Processing" : decision;
        po.setStatus(mappedStatus);
        po.setVendorResponseNote(note);
        po.setRespondedAt(today);
        poRepo.save(po);

        if ("Accepted".equals(decision) && deliveryRepo.findByPoId(poId).isEmpty()) {
            Delivery del = new Delivery();
            del.setId("DEL-" + poId.replaceAll("[^0-9]", ""));
            del.setPoId(poId);
            del.setVendorId(po.getVendorId());
            del.setVendorName(po.getVendorName());
            del.setCarrier("BlueDart Surface Freight");
            del.setTrackingNumber("BD-" + (1000000 + new Random().nextInt(8999999)));
            del.setDispatchDate(today);
            del.setEstimatedArrival(po.getExpectedDeliveryDate());
            del.setStatus("Scheduled");
            DeliveryMilestone m = new DeliveryMilestone();
            m.setTimestamp(today + " 09:00");
            m.setLocation("Supplier Fulfillment Center");
            m.setNote("Order accepted and queued for carrier pickup");
            m.setStatus("Scheduled");
            del.getMilestones().add(m);
            deliveryRepo.save(del);
        }
        return po;
    }

    public List<Delivery> listDeliveries() { return deliveryRepo.findAll(); }

    @Transactional
    public Delivery updateDelivery(String poId, Map<String, String> body) {
        String status = body.get("status");
        String carrier = body.get("carrier");
        String tracking = body.get("trackingNumber");
        String location = body.get("location");
        String note = body.get("note");
        String today = LocalDate.now().toString();
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        PurchaseOrder po = poRepo.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));

        Delivery del = deliveryRepo.findByPoId(poId).orElseGet(() -> {
            Delivery created = new Delivery();
            created.setId("DEL-" + poId.replaceAll("[^0-9]", ""));
            created.setPoId(poId);
            created.setVendorId(po.getVendorId());
            created.setVendorName(po.getVendorName());
            created.setDispatchDate(today);
            created.setEstimatedArrival(po.getExpectedDeliveryDate());
            return created;
        });

        del.setCarrier(carrier);
        del.setTrackingNumber(tracking);
        del.setStatus(status);
        if ("Delivered".equals(status)) del.setDeliveredDate(today);
        if ("Delayed".equals(status)) del.setDelayReason(note);

        DeliveryMilestone m = new DeliveryMilestone();
        m.setTimestamp(stamp);
        m.setLocation(location);
        m.setNote(note);
        m.setStatus(status);
        del.getMilestones().add(m);

        if ("Delivered".equals(status)) {
            po.setStatus("Delivered");
            poRepo.save(po);
        } else if (List.of("In Transit", "Picked Up", "Out for Delivery").contains(status)) {
            po.setStatus("In Transit");
            poRepo.save(po);
        }

        return deliveryRepo.save(del);
    }

    public List<GoodsReceipt> listGoodsReceipts() { return grnRepo.findAll(); }

    @Transactional
    public GoodsReceipt logGoodsReceipt(GoodsReceipt input) {
        PurchaseOrder po = poRepo.findById(input.getPoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        int orderedQty = po.getItems().stream().mapToInt(PurchaseOrderItem::getQuantity).sum();
        double unitAvg = orderedQty > 0 ? po.getTotalAmount() / orderedQty : po.getTotalAmount();
        double acceptedValue = Math.round(input.getAcceptedQty() * unitAvg);

        int maxGrn = grnRepo.findAll().stream()
                .mapToInt(g -> {
                    try {
                        return Integer.parseInt(g.getId().replaceAll("[^0-9]", ""));
                    } catch (Exception e) {
                        return 1028;
                    }
                })
                .max()
                .orElse(1028);
        input.setId("GRN-" + Math.max(1029, maxGrn + 1));
        input.setVendorId(po.getVendorId());
        input.setVendorName(po.getVendorName());
        input.setReceivedDate(LocalDate.now().toString());
        input.setOrderedQty(orderedQty);
        input.setRejectedQty(Math.max(0, input.getReceivedQty() - input.getAcceptedQty()));
        input.setAcceptedValue(acceptedValue);
        GoodsReceipt saved = grnRepo.save(input);

        po.setStatus("Delivered");
        poRepo.save(po);

        if (!"Failed".equalsIgnoreCase(input.getInspectionStatus())) {
            deliveryRepo.findByPoId(po.getId()).ifPresent(del -> {
                del.setStatus("Delivered");
                if (del.getDeliveredDate() == null) {
                    del.setDeliveredDate(LocalDate.now().toString());
                }
                del.setDelayReason(null);
                deliveryRepo.save(del);
            });
        }

        for (Invoice inv : invoiceRepo.findByPoId(po.getId())) {
            inv.setGrnId(saved.getId());
            inv.setGrnAmount(acceptedValue);
            boolean matched = Math.abs(inv.getBilledAmount() - acceptedValue) < 1
                    && Math.abs(inv.getPoAmount() - acceptedValue) < 1;
            inv.setMatchStatus(matched ? "Matched" : "Variance Detected");
            invoiceRepo.save(inv);
        }
        return saved;
    }

    public List<Invoice> listInvoices() { return invoiceRepo.findAll(); }

    @Transactional
    public Invoice submitInvoice(Invoice input) {
        PurchaseOrder po = poRepo.findById(input.getPoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        Optional<GoodsReceipt> grnOpt = grnRepo.findByPoId(po.getId());
        double grnAmount = grnOpt.map(GoodsReceipt::getAcceptedValue).orElse(0.0);

        String matchStatus = "Pending GRN";
        if (grnOpt.isPresent()) {
            boolean matched = Math.abs(input.getBilledAmount() - po.getTotalAmount()) < 1
                    && Math.abs(input.getBilledAmount() - grnAmount) < 1;
            matchStatus = matched ? "Matched" : "Variance Detected";
        }

        int maxInv = invoiceRepo.findAll().stream()
                .mapToInt(i -> {
                    try {
                        return Integer.parseInt(i.getId().replaceAll("[^0-9]", ""));
                    } catch (Exception e) {
                        return 507;
                    }
                })
                .max()
                .orElse(507);
        String nextInvId = "INV" + Math.max(508, maxInv + 1);
        input.setId(nextInvId);
        if (input.getInvoiceNumber() == null || input.getInvoiceNumber().isBlank()) {
            input.setInvoiceNumber(nextInvId);
        }
        input.setVendorId(po.getVendorId());
        input.setVendorName(po.getVendorName());
        input.setSubmittedDate(LocalDate.now().toString());
        input.setPoAmount(po.getTotalAmount());
        input.setGrnId(grnOpt.map(GoodsReceipt::getId).orElse(null));
        input.setGrnAmount(grnAmount);
        input.setMatchStatus(matchStatus);
        input.setStatus("Under Review");
        return invoiceRepo.save(input);
    }

    @Transactional
    public Invoice reviewInvoice(String invoiceId, String decision, String reason) {
        Invoice inv = invoiceRepo.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));
        inv.setStatus(decision);
        inv.setRejectionReason("Rejected".equals(decision) ? reason : null);
        invoiceRepo.save(inv);

        Optional<Payment> existingPay = paymentRepo.findByInvoiceId(invoiceId);
        if ("Approved".equals(decision)) {
            if (existingPay.isPresent()) {
                Payment p = existingPay.get();
                if (!"Paid".equals(p.getStatus())) {
                    p.setAmount(inv.getBilledAmount());
                    p.setStatus("Pending");
                    paymentRepo.save(p);
                }
            } else {
                int maxPay = paymentRepo.findAll().stream()
                        .mapToInt(p -> {
                            try {
                                return Integer.parseInt(p.getId().replaceAll("[^0-9]", ""));
                            } catch (Exception e) {
                                return 207;
                            }
                        })
                        .max()
                        .orElse(207);
                Payment pay = new Payment();
                pay.setId("PAY" + Math.max(208, maxPay + 1));
                pay.setInvoiceId(inv.getId());
                pay.setInvoiceNumber(inv.getInvoiceNumber());
                pay.setPoId(inv.getPoId());
                pay.setVendorId(inv.getVendorId());
                pay.setVendorName(inv.getVendorName());
                pay.setAmount(inv.getBilledAmount());
                pay.setDueDate(inv.getDueDate());
                pay.setMethod("NEFT / RTGS");
                pay.setReferenceCode("UTR-" + LocalDate.now().getYear() + "-" + (1000 + new Random().nextInt(9000)));
                pay.setStatus("Pending");
                paymentRepo.save(pay);
            }
        } else if ("Rejected".equals(decision) && existingPay.isPresent()) {
            Payment p = existingPay.get();
            p.setStatus("Rejected");
            paymentRepo.save(p);
        }
        return inv;
    }

    public List<Payment> listPayments() { return paymentRepo.findAll(); }

    @Transactional
    public Payment settlePayment(String paymentId, String method, String referenceCode) {
        Payment pay = paymentRepo.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found"));
        boolean alreadyPaid = "Paid".equals(pay.getStatus());

        double settledAmount = pay.getAmount();
        if (settledAmount <= 0) {
            settledAmount = invoiceRepo.findById(pay.getInvoiceId())
                    .map(Invoice::getBilledAmount)
                    .orElse(0.0);
            pay.setAmount(settledAmount);
        }

        pay.setStatus("Paid");
        pay.setPaidDate(LocalDate.now().toString());
        pay.setMethod(method);
        pay.setReferenceCode(referenceCode);
        paymentRepo.save(pay);

        invoiceRepo.findById(pay.getInvoiceId()).ifPresent(inv -> {
            inv.setStatus("Paid");
            invoiceRepo.save(inv);
        });
        poRepo.findById(pay.getPoId()).ifPresent(po -> {
            po.setStatus("Closed");
            poRepo.save(po);
        });

        if (!alreadyPaid) {
            final double addAmount = settledAmount;
            vendorRepo.findById(pay.getVendorId()).ifPresent(v -> {
                v.setTotalSpend(v.getTotalSpend() + addAmount);
                vendorRepo.save(v);
            });
        }
        return pay;
    }

    public List<DealRating> listRatings() { return ratingRepo.findAll(); }

    @Transactional
    public DealRating submitDealRating(DealRating input, String ratedBy) {
        PurchaseOrder po = poRepo.findById(input.getPoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));

        double overall = Math.round(((input.getDeliveryRating() + input.getQualityRating()
                + input.getCommunicationRating() + input.getPricingRating()) / 4.0) * 10.0) / 10.0;

        DealRating rating = ratingRepo.findByPoId(po.getId()).orElseGet(() -> {
            DealRating r = new DealRating();
            r.setId("RAT-" + (101 + ratingRepo.count()));
            r.setPoId(po.getId());
            return r;
        });

        rating.setPoTitle(po.getTitle());
        rating.setVendorId(po.getVendorId());
        rating.setVendorName(po.getVendorName());
        rating.setDealValue(po.getTotalAmount());
        rating.setCompletedDate(deliveryRepo.findByPoId(po.getId())
                .map(Delivery::getDeliveredDate)
                .orElse(po.getExpectedDeliveryDate()));
        rating.setRatedDate(LocalDate.now().toString());
        rating.setRatedBy(ratedBy);
        rating.setOverallRating(overall);
        rating.setDeliveryRating(input.getDeliveryRating());
        rating.setQualityRating(input.getQualityRating());
        rating.setCommunicationRating(input.getCommunicationRating());
        rating.setPricingRating(input.getPricingRating());
        rating.setWouldRehire(input.isWouldRehire());
        rating.setComment(input.getComment());
        DealRating saved = ratingRepo.save(rating);

        List<DealRating> vendorRatings = ratingRepo.findByVendorId(po.getVendorId());
        if (!vendorRatings.isEmpty()) {
            int avgDelivery = (int) Math.round(vendorRatings.stream().mapToInt(DealRating::getDeliveryRating).average().orElse(0) * 20);
            int avgQuality = (int) Math.round(vendorRatings.stream().mapToInt(DealRating::getQualityRating).average().orElse(0) * 20);
            vendorRepo.findById(po.getVendorId()).ifPresent(v -> {
                v.setOnTimeRate(avgDelivery);
                v.setQualityScore(avgQuality);
                double weighted = Math.round((avgDelivery * 0.40 + avgQuality * 0.30 + v.getFulfilmentRate() * 0.20 + v.getInvoiceAccuracy() * 0.10) * 10.0) / 10.0;
                v.setOverallScore(weighted);
                v.setRating((int) Math.round(weighted));
                vendorRepo.save(v);
            });
        }
        return saved;
    }

    public List<VendorComparisonProfile> listComparisonProfiles() { return comparisonRepo.findAll(); }

    public VendorComparisonProfile saveComparisonProfile(VendorComparisonProfile profile) {
        return comparisonRepo.save(profile);
    }

    @Transactional
    public VendorComparisonProfile addPriorDelivery(String vendorId, PriorClientDelivery delivery) {
        VendorComparisonProfile profile = comparisonRepo.findById(vendorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comparison profile not found"));
        profile.getPriorDeliveries().add(0, delivery);
        return comparisonRepo.save(profile);
    }

    public Map<String, Object> getAnalyticsSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalVendors", vendorRepo.count());
        summary.put("purchaseOrders", poRepo.count());
        summary.put("deliveries", deliveryRepo.count());
        summary.put("invoices", invoiceRepo.count());
        summary.put("payments", paymentRepo.count());
        summary.put("ratings", ratingRepo.count());
        return summary;
    }
}
