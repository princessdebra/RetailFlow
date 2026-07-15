package com.retailflow.pos;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * The very first test to run after cloning this project. If this passes,
 * three things are confirmed at once: the Spring context wires up cleanly
 * (all the @Configuration classes, the security filter chain, the
 * TenantFilterAspect), Flyway successfully applies V1__baseline_schema.sql,
 * and that schema is at least broadly H2-compatible.
 *
 * KNOWN RISK, flagged honestly: this migration uses MySQL-specific syntax —
 * JSON columns, DATETIME(6), CHECK constraints — written for and only
 * verified against MySQL 8 syntax rules by hand (no MySQL instance was
 * available to actually run this against while writing it). H2's MODE=MySQL
 * compatibility mode covers a lot but not everything. If this test fails on
 * the Flyway step, the fix is almost certainly one of:
 *   1. A minor H2/MySQL syntax difference in V1 (check the failing line),
 *      OR
 *   2. Switching integration tests to Testcontainers with a real MySQL 8
 *      image instead of H2 — the more reliable long-term choice, since it
 *      tests against the actual database engine this app targets.
 */
@SpringBootTest
@ActiveProfiles("test")
class RetailflowPosApplicationTests {

    @Test
    void contextLoads() {
        // Intentionally empty: a successful Spring context load (including
        // the Flyway migration running during startup) is the assertion.
    }
}
