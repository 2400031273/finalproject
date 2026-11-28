package com.klu.ps042.contribution;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@EnableDiscoveryClient
@SpringBootApplication
public class ContributionServiceApplication {
    public static void main(String[] args) { SpringApplication.run(ContributionServiceApplication.class, args); }
}
