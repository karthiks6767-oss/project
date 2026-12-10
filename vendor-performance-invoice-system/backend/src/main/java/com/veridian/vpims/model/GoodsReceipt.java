package com.veridian.vpims.model;

import jakarta.persistence.*;

@Entity
@Table(name = "goods_receipts")
public class GoodsReceipt {
    @Id
    private String id;
    private String poId;
    private String vendorId;
    private String vendorName;
    private String receivedDate;
    private String inspectorName;
    private int orderedQty;
    private int receivedQty;
    private int acceptedQty;
    private int rejectedQty;
    private double acceptedValue;
    private String inspectionStatus;

    @Column(length = 1000)
    private String notes;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }
    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }
    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }
    public String getReceivedDate() { return receivedDate; }
    public void setReceivedDate(String receivedDate) { this.receivedDate = receivedDate; }
    public String getInspectorName() { return inspectorName; }
    public void setInspectorName(String inspectorName) { this.inspectorName = inspectorName; }
    public int getOrderedQty() { return orderedQty; }
    public void setOrderedQty(int orderedQty) { this.orderedQty = orderedQty; }
    public int getReceivedQty() { return receivedQty; }
    public void setReceivedQty(int receivedQty) { this.receivedQty = receivedQty; }
    public int getAcceptedQty() { return acceptedQty; }
    public void setAcceptedQty(int acceptedQty) { this.acceptedQty = acceptedQty; }
    public int getRejectedQty() { return rejectedQty; }
    public void setRejectedQty(int rejectedQty) { this.rejectedQty = rejectedQty; }
    public double getAcceptedValue() { return acceptedValue; }
    public void setAcceptedValue(double acceptedValue) { this.acceptedValue = acceptedValue; }
    public String getInspectionStatus() { return inspectionStatus; }
    public void setInspectionStatus(String inspectionStatus) { this.inspectionStatus = inspectionStatus; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
