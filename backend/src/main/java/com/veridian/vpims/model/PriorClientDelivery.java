package com.veridian.vpims.model;

import jakarta.persistence.*;

@Entity
@Table(name = "prior_client_deliveries")
public class PriorClientDelivery {
    @Id
    private String id;
    private String clientCompany;
    private String industry;
    private String contractTitle;
    private String deliveryDate;
    private double contractValue;
    private String outcome;
    private int daysVariance;
    private int qualityRating;

    @Column(length = 1000)
    private String clientFeedback;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getClientCompany() { return clientCompany; }
    public void setClientCompany(String clientCompany) { this.clientCompany = clientCompany; }
    public String getIndustry() { return industry; }
    public void setIndustry(String industry) { this.industry = industry; }
    public String getContractTitle() { return contractTitle; }
    public void setContractTitle(String contractTitle) { this.contractTitle = contractTitle; }
    public String getDeliveryDate() { return deliveryDate; }
    public void setDeliveryDate(String deliveryDate) { this.deliveryDate = deliveryDate; }
    public double getContractValue() { return contractValue; }
    public void setContractValue(double contractValue) { this.contractValue = contractValue; }
    public String getOutcome() { return outcome; }
    public void setOutcome(String outcome) { this.outcome = outcome; }
    public int getDaysVariance() { return daysVariance; }
    public void setDaysVariance(int daysVariance) { this.daysVariance = daysVariance; }
    public int getQualityRating() { return qualityRating; }
    public void setQualityRating(int qualityRating) { this.qualityRating = qualityRating; }
    public String getClientFeedback() { return clientFeedback; }
    public void setClientFeedback(String clientFeedback) { this.clientFeedback = clientFeedback; }
}
