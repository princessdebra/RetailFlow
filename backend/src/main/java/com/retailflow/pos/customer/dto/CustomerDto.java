package com.retailflow.pos.customer.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code Customer} zod schema exactly. */
@Getter
@Setter
@NoArgsConstructor
public class CustomerDto {
    private String id;
    private String businessId;
    private String name;
    private String phone;
    private String email;
    private Integer loyaltyPoints;
    private BigDecimal totalSpent;
    private Integer visitCount;
    private String createdAt;
}
