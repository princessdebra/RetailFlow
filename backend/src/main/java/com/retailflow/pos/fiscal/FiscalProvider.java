package com.retailflow.pos.fiscal;

/**
 * Which tax-authority rail signs a sale. {@code simulated} is the built-in
 * device that needs no credentials — it signs locally so fiscal receipts work
 * on a laptop with no KRA/FIRS account. {@code etims} (Kenya, KRA eTIMS) and
 * {@code firs} (Nigeria) are the live rails, selected per deployment.
 */
public enum FiscalProvider {
    simulated,
    etims,
    firs
}
