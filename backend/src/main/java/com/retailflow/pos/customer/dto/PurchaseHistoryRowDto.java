package com.retailflow.pos.customer.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code PurchaseHistoryRow} exactly. */
@Getter
@Setter
@NoArgsConstructor
public class PurchaseHistoryRowDto {
    private String saleId;
    private String receiptNo;
    private BigDecimal total;
    private Integer itemCount;
    private Integer pointsEarned;
    private String createdAt;
}
