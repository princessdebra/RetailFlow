package com.retailflow.pos.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Pins the transaction advisor's order explicitly (rather than relying on
 * Spring Boot's implicit default) so {@link com.retailflow.pos.common.tenant.TenantFilterAspect}
 * has a documented, deterministic order to run inside of. See that class
 * for the full explanation of why ordering matters here.
 */
@Configuration
@EnableTransactionManagement(order = 100)
public class TransactionOrderConfig {
}
