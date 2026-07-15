package com.retailflow.pos.common.tenant;

/**
 * Per-request tenant state, held in a ThreadLocal. Populated by the JWT
 * authentication filter (Module 2) from the access token's {@code businessId}
 * claim — never from a client-supplied request body or query parameter; see
 * the multi-tenancy rule in the brief: "the backend never trusts a
 * business_id sent from the client."
 *
 * MUST be cleared at the end of every request (the JWT filter does this in a
 * {@code finally} block) — ThreadLocals leak across requests on the same
 * worker thread otherwise, which would be a severe cross-tenant data leak.
 */
public final class TenantContext {

    private static final ThreadLocal<String> CURRENT_BUSINESS_ID = new ThreadLocal<>();
    private static final ThreadLocal<String> CURRENT_ROLE = new ThreadLocal<>();
    private static final ThreadLocal<String> CURRENT_USER_ID = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void set(String businessId, String userId, String role) {
        CURRENT_BUSINESS_ID.set(businessId);
        CURRENT_USER_ID.set(userId);
        CURRENT_ROLE.set(role);
    }

    public static String getBusinessId() {
        return CURRENT_BUSINESS_ID.get();
    }

    public static String getUserId() {
        return CURRENT_USER_ID.get();
    }

    public static String getRole() {
        return CURRENT_ROLE.get();
    }

    public static boolean isPresent() {
        return CURRENT_BUSINESS_ID.get() != null;
    }

    /** Called from a {@code finally} block at the end of every request. */
    public static void clear() {
        CURRENT_BUSINESS_ID.remove();
        CURRENT_USER_ID.remove();
        CURRENT_ROLE.remove();
    }
}
