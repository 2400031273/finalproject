package com.klu.ps042.campaign;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CampaignRepository
        extends JpaRepository<Campaign, Long> {
}