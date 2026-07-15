package com.retailflow.pos.sales.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SaleLineDto {
    private String productId;
    private String name;
    private String sku;
    private BigDecimal unitPrice;
    private int quantity;
    private DiscountDto discount;
}
