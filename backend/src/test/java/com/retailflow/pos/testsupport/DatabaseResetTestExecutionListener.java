package com.retailflow.pos.testsupport;

import org.flywaydb.core.Flyway;
import org.springframework.core.Ordered;
import org.springframework.test.context.TestContext;
import org.springframework.test.context.TestExecutionListener;

/**
 * Resets the database to the migrated + seeded baseline before every test
 * method, so the full-context integration tests can't leak state into each
 * other through the shared database. (They all run against one MySQL schema,
 * reusing the seeded demo business; without this, e.g. one test changing that
 * business's tax rate silently breaks exact-tender checkout assertions in
 * later test classes.)
 *
 * <h2>Why a clean-slate reset rather than {@code @Transactional} rollback</h2>
 * These are full MockMvc integration tests, and several deliberately trigger a
 * service-layer rollback (an oversell, an underpayment) and then keep asserting
 * in the same test method. Under a single shared test-managed transaction, that
 * first rollback marks the whole transaction rollback-only and every later
 * statement in the test fails. A real reset sidesteps that entirely, and keeps
 * the application's real per-request transaction boundaries intact — the
 * pessimistic locks in inventory, the receipt-number availability check, and
 * the per-transaction tenant-filter activation all behave exactly as they do in
 * production, instead of being collapsed into one outer test transaction.
 *
 * <p>Registered globally via {@code META-INF/spring.factories}, so it applies to
 * every Spring integration test with no per-class annotation. Plain unit tests
 * with no Spring {@code TestContext} (e.g. {@code PricingCalculatorTest}) are
 * unaffected.
 */
public class DatabaseResetTestExecutionListener implements TestExecutionListener, Ordered {

    @Override
    public void beforeTestMethod(TestContext testContext) {
        Flyway flyway = testContext.getApplicationContext().getBean(Flyway.class);
        flyway.clean();
        flyway.migrate();
    }

    @Override
    public int getOrder() {
        // Run after Spring's built-in listeners (dependency injection at 2000,
        // transactional at 4000, SQL scripts at 5000) so the context and any
        // injected fields are fully prepared before we touch the schema.
        return 10_000;
    }
}
