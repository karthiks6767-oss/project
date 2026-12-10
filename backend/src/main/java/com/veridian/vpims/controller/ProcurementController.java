package com.veridian.vpims.controller;

import com.veridian.vpims.model.*;
import com.veridian.vpims.service.ProcurementService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class ProcurementController {
    private final ProcurementService service;

    public ProcurementController(ProcurementService service) {
        this.service = service;
    }

    @GetMapping("/vendors")
    public List<Vendor> listVendors() {
        return service.listVendors();
    }

    @PutMapping("/vendors/{id}")
    @PreAuthorize("hasAnyRole('BUYER', 'VENDOR')")
    public Vendor updateVendor(@PathVariable String id, @RequestBody Vendor updates) {
        return service.updateVendor(id, updates);
    }

    @DeleteMapping("/vendors/{id}")
    @PreAuthorize("hasRole('BUYER')")
    public void deleteVendor(@PathVariable String id) {
        service.deleteVendor(id);
    }

    @GetMapping("/purchase-orders")
    public List<PurchaseOrder> listPurchaseOrders() {
        return service.listPurchaseOrders();
    }

    @PostMapping("/purchase-orders")
    @PreAuthorize("hasRole('BUYER')")
    public PurchaseOrder createPurchaseOrder(@RequestBody PurchaseOrder input) {
        return service.createPurchaseOrder(input);
    }

    @PatchMapping("/purchase-orders/{id}/respond")
    @PreAuthorize("hasRole('VENDOR')")
    public PurchaseOrder respondToPurchaseOrder(@PathVariable String id, @RequestBody Map<String, String> body) {
        return service.respondToPurchaseOrder(id, body.get("decision"), body.getOrDefault("note", ""));
    }

    @GetMapping("/deliveries")
    public List<Delivery> listDeliveries() {
        return service.listDeliveries();
    }

    @PutMapping("/deliveries/{poId}")
    @PreAuthorize("hasRole('VENDOR')")
    public Delivery updateDelivery(@PathVariable String poId, @RequestBody Map<String, String> body) {
        return service.updateDelivery(poId, body);
    }

    @GetMapping("/goods-receipts")
    public List<GoodsReceipt> listGoodsReceipts() {
        return service.listGoodsReceipts();
    }

    @PostMapping("/goods-receipts")
    @PreAuthorize("hasRole('BUYER')")
    public GoodsReceipt logGoodsReceipt(@RequestBody GoodsReceipt input) {
        return service.logGoodsReceipt(input);
    }

    @GetMapping("/invoices")
    public List<Invoice> listInvoices() {
        return service.listInvoices();
    }

    @PostMapping("/invoices")
    @PreAuthorize("hasRole('VENDOR')")
    public Invoice submitInvoice(@RequestBody Invoice input) {
        return service.submitInvoice(input);
    }

    @PatchMapping("/invoices/{id}/review")
    @PreAuthorize("hasRole('BUYER')")
    public Invoice reviewInvoice(@PathVariable String id, @RequestBody Map<String, String> body) {
        return service.reviewInvoice(id, body.get("decision"), body.get("reason"));
    }

    @GetMapping("/payments")
    public List<Payment> listPayments() {
        return service.listPayments();
    }

    @PatchMapping("/payments/{id}/settle")
    @PreAuthorize("hasRole('BUYER')")
    public Payment settlePayment(@PathVariable String id, @RequestBody Map<String, String> body) {
        return service.settlePayment(id, body.get("method"), body.get("referenceCode"));
    }

    @GetMapping("/ratings")
    public List<DealRating> listRatings() {
        return service.listRatings();
    }

    @PostMapping("/ratings")
    @PreAuthorize("hasRole('BUYER')")
    public DealRating submitDealRating(@RequestBody DealRating input, Authentication auth) {
        String ratedBy = auth != null ? auth.getName() : "Buyer Lead";
        return service.submitDealRating(input, ratedBy);
    }

    @GetMapping("/comparison-profiles")
    public List<VendorComparisonProfile> listComparisonProfiles() {
        return service.listComparisonProfiles();
    }

    @PostMapping("/comparison-profiles")
    public VendorComparisonProfile saveComparisonProfile(@RequestBody VendorComparisonProfile profile) {
        return service.saveComparisonProfile(profile);
    }

    @PostMapping("/comparison-profiles/{vendorId}/deliveries")
    public VendorComparisonProfile addPriorDelivery(
            @PathVariable String vendorId, @RequestBody PriorClientDelivery delivery) {
        return service.addPriorDelivery(vendorId, delivery);
    }

    @GetMapping("/analytics/summary")
    public Map<String, Object> analyticsSummary() {
        return service.getAnalyticsSummary();
    }
}
