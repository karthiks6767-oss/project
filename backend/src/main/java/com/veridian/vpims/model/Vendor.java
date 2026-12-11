package com.veridian.vpims.model;

import jakarta.persistence.*;

@Entity
@Table(name = "vendors")
public class Vendor {
    @Id
    private String id;
    private String name;
    private String shortName;
    private String category;
    private String contactName;
    private String location;

    @Column(unique = true, nullable = false)
    private String email;

    private String phone;
    private String address;
    private String taxId;
    private String paymentTerms;
    private String bankAccountMasked;
    private String status;
    private int rating;
    private int onTimeRate;
    private int qualityScore;
    private int fulfilmentRate;
    private int invoiceAccuracy;
    private double overallScore;
    private double totalSpend;
    private String joinedDate;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getShortName() { return shortName; }
    public void setShortName(String shortName) { this.shortName = shortName; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getTaxId() { return taxId; }
    public void setTaxId(String taxId) { this.taxId = taxId; }
    public String getPaymentTerms() { return paymentTerms; }
    public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }
    public String getBankAccountMasked() { return bankAccountMasked; }
    public void setBankAccountMasked(String bankAccountMasked) { this.bankAccountMasked = bankAccountMasked; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
    public int getOnTimeRate() { return onTimeRate; }
    public void setOnTimeRate(int onTimeRate) { this.onTimeRate = onTimeRate; }
    public int getQualityScore() { return qualityScore; }
    public void setQualityScore(int qualityScore) { this.qualityScore = qualityScore; }
    public int getFulfilmentRate() { return fulfilmentRate; }
    public void setFulfilmentRate(int fulfilmentRate) { this.fulfilmentRate = fulfilmentRate; }
    public int getInvoiceAccuracy() { return invoiceAccuracy; }
    public void setInvoiceAccuracy(int invoiceAccuracy) { this.invoiceAccuracy = invoiceAccuracy; }
    public double getOverallScore() { return overallScore; }
    public void setOverallScore(double overallScore) { this.overallScore = overallScore; }
    public double getTotalSpend() { return totalSpend; }
    public void setTotalSpend(double totalSpend) { this.totalSpend = totalSpend; }
    public String getJoinedDate() { return joinedDate; }
    public void setJoinedDate(String joinedDate) { this.joinedDate = joinedDate; }
}
