package com.deployguard.deployment;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "engineer_feedback")
public class EngineerFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String feedbackId = UUID.randomUUID().toString();

    @Column(nullable = false, length = 150)
    private String applicationName;

    @Column(nullable = false, length = 30)
    private String environment;

    @Column(nullable = false, length = 20)
    private String classification;

    @Column(nullable = false, length = 20)
    private String outcome;

    @Column(nullable = false, length = 12000)
    private String recommendation;

    @Column(length = 2000)
    private String previousConfiguration;

    @Column(length = 2000)
    private String updatedConfiguration;

    @Column(length = 3000)
    private String details;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public EngineerFeedback() {
    }

    @PrePersist
    public void beforeSave() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public String getFeedbackId() { return feedbackId; }
    public String getApplicationName() { return applicationName; }
    public String getEnvironment() { return environment; }
    public String getClassification() { return classification; }
    public String getOutcome() { return outcome; }
    public String getRecommendation() { return recommendation; }
    public String getPreviousConfiguration() { return previousConfiguration; }
    public String getUpdatedConfiguration() { return updatedConfiguration; }
    public String getDetails() { return details; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setApplicationName(String value) { applicationName = value; }
    public void setEnvironment(String value) { environment = value; }
    public void setClassification(String value) { classification = value; }
    public void setOutcome(String value) { outcome = value; }
    public void setRecommendation(String value) { recommendation = value; }
    public void setPreviousConfiguration(String value) { previousConfiguration = value; }
    public void setUpdatedConfiguration(String value) { updatedConfiguration = value; }
    public void setDetails(String value) { details = value; }
}