package com.retailflow.pos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * Entry point. JPA auditing (createdAt/updatedAt) is enabled here rather than
 * per-entity so every entity that extends BaseEntity gets it for free.
 */
@SpringBootApplication
@EnableJpaAuditing
public class RetailflowPosApplication {
    public static void main(String[] args) {
        SpringApplication.run(RetailflowPosApplication.class, args);
    }
}
