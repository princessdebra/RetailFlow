package com.retailflow.pos.common.entity;

import com.retailflow.pos.common.tenant.TenantContext;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Filter;

/**
 * The append-only counterpart to {@link TenantEntity} — same business_id
 * column and the same {@code tenantFilter} Hibernate filter, just built on
 * {@link ImmutableEntity} (no updatedAt) instead of {@link BaseEntity}.
 *
 * The {@code @FilterDef} (the filter's definition) lives once on
 * {@link TenantEntity}; Hibernate 6.5 rejects the same filter name being
 * defined by more than one class ("Multiple '@FilterDef' annotations define
 * a filter named 'tenantFilter'"). Here we only *use* the filter via
 * {@code @Filter}, which references it by name — the definition is global
 * once registered, so it applies to this hierarchy too. JPA mapped
 * superclasses don't support multiple inheritance, which is why the mutable
 * and immutable hierarchies diverge below this point anyway.
 */
@Getter
@Setter
@MappedSuperclass
@Filter(name = "tenantFilter", condition = "business_id = :businessId")
public abstract class ImmutableTenantEntity extends ImmutableEntity {

    @Column(name = "business_id", length = 36, nullable = false, updatable = false)
    private String businessId;

    @PrePersist
    protected void ensureBusinessId() {
        if (businessId == null) {
            businessId = TenantContext.getBusinessId();
        }
    }
}
