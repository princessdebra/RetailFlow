package com.retailflow.pos.product.dto;

import java.math.BigDecimal;
import java.util.Map;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Matches the frontend's {@code Product} zod schema. {@code onHand} is
 * included here for convenience (left-joined from the {@code inventory}
 * table) but is NOT the authoritative source once Module 5 exists — that's
 * {@code GET /api/v1/inventory}. Right now (before Module 5), this is
 * always 0 for every product, since nothing has a stock receipt yet.
 */
@Getter
@Setter
@NoArgsConstructor
public class ProductDto {
    private String id;
    private String businessId;
    private String sku;
    private String barcode;
    private String name;
    private String categoryId;
    private BigDecimal costPrice;
    private BigDecimal sellingPrice;
    private Integer reorderLevel;
    private Integer onHand;
    private Map<String, String> attributes;
    private String status;
    private String imageEmoji;
    private String createdAt;
}
