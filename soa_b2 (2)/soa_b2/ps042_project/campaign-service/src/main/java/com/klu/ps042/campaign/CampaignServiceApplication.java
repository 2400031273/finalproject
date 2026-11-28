package com.klu.ps042.campaign;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@EnableDiscoveryClient
@SpringBootApplication
public class CampaignServiceApplication {
    public static void main(String[] args) { SpringApplication.run(CampaignServiceApplication.class, args); }
}
