package com.retailflow.pos.business;

import com.retailflow.pos.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * The tenant itself — extends {@link BaseEntity}, not {@code TenantEntity}:
 * a business doesn't have a business_id, it IS one.
 *
 * {@code attributeSchemaJson} is stored as a raw JSON string rather than a
 * structured object here; Module 4 (Products) and Module 10 (Settings) are
 * where this actually gets parsed into typed {@code AttributeDef} entries
 * and written back. Keeping it untyped at this layer avoids tying the
 * Business entity to a DTO shape that belongs to a different module.
 *
 * {@code @JdbcTypeCode(SqlTypes.JSON)} is Hibernate 6's native JSON column
 * mapping (no third-party hibernate-types library needed) — flagged in the
 * backend README as one more thing worth confirming once this compiles,
 * since it's a newer API surface than most of what's used elsewhere here.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "businesses")
public class Business extends BaseEntity {

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "type", nullable = false)
    private String type;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;

    @Column(name = "tax_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal taxRate;

    @Column(name = "logo_text", nullable = false, length = 4)
    private String logoText;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attribute_schema")
    private String attributeSchemaJson;
}
