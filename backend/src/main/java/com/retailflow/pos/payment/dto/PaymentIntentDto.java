package com.retailflow.pos.payment.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** What the checkout screen polls while waiting for the customer to approve. */
@Getter
@Setter
@NoArgsConstructor
public class PaymentIntentDto {
    private String id;
    private String status;
    private String provider;
    private BigDecimal amount;
    private String phone;
    private String receipt;
    private String failureReason;
    private String createdAt;
}
