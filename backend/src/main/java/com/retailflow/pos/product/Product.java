package com.retailflow.pos.product;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * {@code attributes} is the flexible key-value bag — the actual mechanism
 * (alongside {@code Business.attributeSchemaJson}) behind "one codebase,
 * no industry branching." Mapped straight to {@code Map<String, String>}
 * via Hibernate 6's native JSON support; no separate AttributeDef entity or
 * join table involved — it's intentionally just a flat string map, exactly
 * matching the frontend's {@code Record<string, string>} type.
 *
 * Soft-delete only: {@code status} flips to {@code archived}, the row is
 * never deleted, per the brief ("never hard-delete a product with sales
 * history").
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "products")
public class Product extends TenantEntity {

    @Column(name = "sku", nullable = false)
    private String sku;

    @Column(name = "barcode")
    private String barcode;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "category_id")
    private String categoryId;

    @Column(name = "cost_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal costPrice;

    @Column(name = "selling_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal sellingPrice;

    @Column(name = "reorder_level", nullable = false)
    private Integer reorderLevel = 0;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attributes")
    private Map<String, String> attributes = new HashMap<>();

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ProductStatus status = ProductStatus.active;

    @Column(name = "image_emoji", nullable = false, length = 8)
    private String imageEmoji = "📦";
}
