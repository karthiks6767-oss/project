package com.veridian.vpims.model;

import jakarta.persistence.*;

@Entity
@Table(name = "invoices")
public class Invoice {
    @Id
    private String id;
    private String invoiceNumber;
    private String poId;
    private String grnId;
    private String vendorId;
    private String vendorName;
    private String submittedDate;
    private String dueDate;
    private double poAmount;
    private double grnAmount;
    private double billedAmount;
    private double taxAmount;
    private String matchStatus;
    private String status;

    @Column(length = 1000)
    private String notes;

    @Column(length = 1000)
    private String rejectionReason;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }
    public String getGrnId() { return grnId; }
    public void setGrnId(String grnId) { this.grnId = grnId; }
    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }
    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }
    public String getSubmittedDate() { return submittedDate; }
    public void setSubmittedDate(String submittedDate) { this.submittedDate = submittedDate; }
    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }
    public double getPoAmount() { return poAmount; }
    public void setPoAmount(double poAmount) { this.poAmount = poAmount; }
    public double getGrnAmount() { return grnAmount; }
    public void setGrnAmount(double grnAmount) { this.grnAmount = grnAmount; }
    public double getBilledAmount() { return billedAmount; }
    public void setBilledAmount(double billedAmount) { this.billedAmount = billedAmount; }
    public double getTaxAmount() { return taxAmount; }
    public void setTaxAmount(double taxAmount) { this.taxAmount = taxAmount; }
    public String getMatchStatus() { return matchStatus; }
    public void setMatchStatus(String matchStatus) { this.matchStatus = matchStatus; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
}
