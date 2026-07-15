package com.retailflow.pos.common.tenant;

import jakarta.persistence.EntityManager;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.hibernate.Session;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Activates the Hibernate "tenantFilter" (declared on {@link com.retailflow.pos.common.entity.TenantEntity})
 * at the start of every {@code @Transactional} method, scoping all queries
 * issued inside that transaction to the current tenant.
 *
 * <h2>Why an aspect, and why this exact ordering</h2>
 * Hibernate filters are enabled per-{@code Session}, not globally. With
 * {@code spring.jpa.open-in-view=false} (set deliberately — see application.yml),
 * no Session/EntityManager exists until a {@code @Transactional} boundary
 * opens one. So the filter has to be enabled <em>after</em> the transaction
 * (and therefore the Session) has started, but <em>before</em> the method
 * body runs any query.
 *
 * Spring AOP advisor ordering: a <strong>lower</strong> {@code @Order} value
 * runs more "outer" (first in, last out); a <strong>higher</strong> value
 * runs more "inner". {@link com.retailflow.pos.config.TransactionOrderConfig}
 * pins the transaction advisor's order to 100. This aspect uses 200 — a
 * higher number, so it nests <em>inside</em> the transaction advisor and
 * therefore sees an already-open Session when its {@code @Before} advice runs.
 *
 * If you ever see queries that aren't being tenant-filtered, check this
 * ordering first — it's the single most important wiring to verify when
 * this project is first built and tested (see Module 4's isolation test).
 *
 * This also covers plain Spring Data repository calls from a service method
 * that forgot {@code @Transactional} itself: {@code SimpleJpaRepository}
 * (the class backing every generated repository) carries
 * {@code @Transactional(readOnly = true)} at the class level, so
 * {@code @within(...)} still matches when entering it.
 *
 * <h2>Known limitation</h2>
 * Hibernate filters don't retroactively hide an entity that's already
 * present in the session's first-level cache (e.g. loaded earlier in the
 * same transaction via a different path before the filter was enabled).
 * Since the filter is enabled at the very start of each transaction, this
 * should not occur in practice — but it's why the filter is enabled
 * per-transaction rather than once per HTTP request.
 */
@Aspect
@Component
@Order(200)
public class TenantFilterAspect {

    private static final String FILTER_NAME = "tenantFilter";
    private static final String FILTER_PARAM = "businessId";

    private final EntityManager entityManager;

    public TenantFilterAspect(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Before(
        "@annotation(org.springframework.transaction.annotation.Transactional) || "
        + "@within(org.springframework.transaction.annotation.Transactional)"
    )
    public void enableTenantFilter() {
        String businessId = TenantContext.getBusinessId();
        if (businessId == null) {
            // No authenticated tenant in scope — e.g. login, registration,
            // or a deliberately tenant-agnostic admin operation. Entities
            // without the filter declared are unaffected either way.
            return;
        }
        Session session = entityManager.unwrap(Session.class);
        session.enableFilter(FILTER_NAME).setParameter(FILTER_PARAM, businessId);
    }
}
