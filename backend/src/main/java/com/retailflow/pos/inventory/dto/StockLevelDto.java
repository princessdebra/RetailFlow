package com.retailflow.pos.inventory.dto;

import com.retailflow.pos.product.dto.ProductDto;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code StockLevel}: product + onHand + lastMovement. */
@Getter
@Setter
@NoArgsConstructor
public class StockLevelDto {
    private ProductDto product;
    private Integer onHand;
    private String lastMovement;
}
