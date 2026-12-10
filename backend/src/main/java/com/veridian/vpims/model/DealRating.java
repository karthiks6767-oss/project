package com.veridian.vpims.model;

import jakarta.persistence.*;

@Entity
@Table(name = "deal_ratings")
public class DealRating {
    @Id
    private String id;

    @Column(unique = true, nullable = false)
    private String poId;

    private String poTitle;
    private String vendorId;
    private String vendorName;
    private double dealValue;
    private String completedDate;
    private String ratedDate;
    private String ratedBy;
    private double overallRating;
    private int deliveryRating;
    private int qualityRating;
    private int communicationRating;
    private int pricingRating;
    private boolean wouldRehire;

    @Column(length = 1200)
    private String comment;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }
    public String getPoTitle() { return poTitle; }
    public void setPoTitle(String poTitle) { this.poTitle = poTitle; }
    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }
    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }
    public double getDealValue() { return dealValue; }
    public void setDealValue(double dealValue) { this.dealValue = dealValue; }
    public String getCompletedDate() { return completedDate; }
    public void setCompletedDate(String completedDate) { this.completedDate = completedDate; }
    public String getRatedDate() { return ratedDate; }
    public void setRatedDate(String ratedDate) { this.ratedDate = ratedDate; }
    public String getRatedBy() { return ratedBy; }
    public void setRatedBy(String ratedBy) { this.ratedBy = ratedBy; }
    public double getOverallRating() { return overallRating; }
    public void setOverallRating(double overallRating) { this.overallRating = overallRating; }
    public int getDeliveryRating() { return deliveryRating; }
    public void setDeliveryRating(int deliveryRating) { this.deliveryRating = deliveryRating; }
    public int getQualityRating() { return qualityRating; }
    public void setQualityRating(int qualityRating) { this.qualityRating = qualityRating; }
    public int getCommunicationRating() { return communicationRating; }
    public void setCommunicationRating(int communicationRating) { this.communicationRating = communicationRating; }
    public int getPricingRating() { return pricingRating; }
    public void setPricingRating(int pricingRating) { this.pricingRating = pricingRating; }
    public boolean isWouldRehire() { return wouldRehire; }
    public void setWouldRehire(boolean wouldRehire) { this.wouldRehire = wouldRehire; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
}
