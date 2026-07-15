package com.retailflow.pos.common.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Filter;
import org.hibernate.annotations.FilterDef;
import org.hibernate.annotations.ParamDef;
import com.retailflow.pos.common.tenant.TenantContext;

/**
 * Every business-owned table extends this. It declares the {@code business_id}
 * column AND a Hibernate filter ("tenantFilter") that, once enabled on the
 * current session, transparently appends {@code WHERE business_id = :businessId}
 * to every query Hibernate issues for the entity — including ones generated
 * by inherited Spring Data methods like {@code findById}, {@code findAll},
 * and lazy collection loads. This is what makes tenant scoping centralized
 * rather than something every repository/controller has to remember.
 *
 * The filter is enabled per-transaction by {@link com.retailflow.pos.common.tenant.TenantFilterAspect}
 * — see that class for the activation mechanism and its ordering contract,
 * and for one known limitation (filters don't retroactively hide an entity
 * that's already in the session's first-level cache).
 *
 * On create, {@code businessId} is auto-populated from {@link TenantContext}
 * if not already set, so application code never has to set it explicitly —
 * removing the chance of a typo'd or omitted tenant assignment on insert.
 */
@Getter
@Setter
@MappedSuperclass
@FilterDef(name = "tenantFilter", parameters = @ParamDef(name = "businessId", type = String.class))
@Filter(name = "tenantFilter", condition = "business_id = :businessId")
public abstract class TenantEntity extends BaseEntity {

    @Column(name = "business_id", length = 36, nullable = false, updatable = false)
    private String businessId;

    @PrePersist
    protected void ensureBusinessId() {
        if (businessId == null) {
            businessId = TenantContext.getBusinessId();
        }
    }
}
