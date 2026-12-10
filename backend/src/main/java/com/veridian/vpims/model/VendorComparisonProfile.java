package com.veridian.vpims.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "vendor_comparison_profiles")
public class VendorComparisonProfile {
    @Id
    private String vendorId;
    private String vendorName;
    private String category;
    private String relationshipStatus;
    private int yearsInBusiness;
    private String headquarters;
    private String riskLevel;
    private String auditSummary;
    private int priceScore;
    private String priceBenchmarkLabel;
    private int qualityScore;
    private int onTimeDeliveryScore;
    private int complianceScore;
    private int warrantyMonths;
    private double defectRatePct;
    private int leadTimeDays;
    private String paymentTerms;

    @ElementCollection(fetch = FetchType.EAGER)
    private List<String> certifications = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    private List<String> keyBenefits = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    private List<String> tradeOffs = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "profile_vendor_id")
    private List<PriorClientDelivery> priorDeliveries = new ArrayList<>();

    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }
    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getRelationshipStatus() { return relationshipStatus; }
    public void setRelationshipStatus(String relationshipStatus) { this.relationshipStatus = relationshipStatus; }
    public int getYearsInBusiness() { return yearsInBusiness; }
    public void setYearsInBusiness(int yearsInBusiness) { this.yearsInBusiness = yearsInBusiness; }
    public String getHeadquarters() { return headquarters; }
    public void setHeadquarters(String headquarters) { this.headquarters = headquarters; }
    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
    public String getAuditSummary() { return auditSummary; }
    public void setAuditSummary(String auditSummary) { this.auditSummary = auditSummary; }
    public int getPriceScore() { return priceScore; }
    public void setPriceScore(int priceScore) { this.priceScore = priceScore; }
    public String getPriceBenchmarkLabel() { return priceBenchmarkLabel; }
    public void setPriceBenchmarkLabel(String priceBenchmarkLabel) { this.priceBenchmarkLabel = priceBenchmarkLabel; }
    public int getQualityScore() { return qualityScore; }
    public void setQualityScore(int qualityScore) { this.qualityScore = qualityScore; }
    public int getOnTimeDeliveryScore() { return onTimeDeliveryScore; }
    public void setOnTimeDeliveryScore(int onTimeDeliveryScore) { this.onTimeDeliveryScore = onTimeDeliveryScore; }
    public int getComplianceScore() { return complianceScore; }
    public void setComplianceScore(int complianceScore) { this.complianceScore = complianceScore; }
    public int getWarrantyMonths() { return warrantyMonths; }
    public void setWarrantyMonths(int warrantyMonths) { this.warrantyMonths = warrantyMonths; }
    public double getDefectRatePct() { return defectRatePct; }
    public void setDefectRatePct(double defectRatePct) { this.defectRatePct = defectRatePct; }
    public int getLeadTimeDays() { return leadTimeDays; }
    public void setLeadTimeDays(int leadTimeDays) { this.leadTimeDays = leadTimeDays; }
    public String getPaymentTerms() { return paymentTerms; }
    public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }
    public List<String> getCertifications() { return certifications; }
    public void setCertifications(List<String> certifications) { this.certifications = certifications; }
    public List<String> getKeyBenefits() { return keyBenefits; }
    public void setKeyBenefits(List<String> keyBenefits) { this.keyBenefits = keyBenefits; }
    public List<String> getTradeOffs() { return tradeOffs; }
    public void setTradeOffs(List<String> tradeOffs) { this.tradeOffs = tradeOffs; }
    public List<PriorClientDelivery> getPriorDeliveries() { return priorDeliveries; }
    public void setPriorDeliveries(List<PriorClientDelivery> priorDeliveries) { this.priorDeliveries = priorDeliveries; }
}
