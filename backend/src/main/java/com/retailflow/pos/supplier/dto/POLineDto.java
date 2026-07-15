package com.retailflow.pos.supplier.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class POLineDto {
    private String productId;
    private String productName;
    private String sku;
    private Integer quantity;
    private BigDecimal unitCost;
    private Integer receivedQty;
}
