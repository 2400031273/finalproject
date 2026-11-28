package com.klu.ps042.campaign;

import jakarta.persistence.*;

@Entity
@Table(name = "campaigns")
public class Campaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    private String description;

    private double goalAmount;

    private double raisedAmount;

    private String creator;

    public Campaign() {
    }

    public Campaign(String title, String description,
                    double goalAmount, double raisedAmount,
                    String creator) {

        this.title = title;
        this.description = description;
        this.goalAmount = goalAmount;
        this.raisedAmount = raisedAmount;
        this.creator = creator;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public double getGoalAmount() {
        return goalAmount;
    }

    public double getRaisedAmount() {
        return raisedAmount;
    }

    public String getCreator() {
        return creator;
    }

    public void setRaisedAmount(double raisedAmount) {
        this.raisedAmount = raisedAmount;
    }
}