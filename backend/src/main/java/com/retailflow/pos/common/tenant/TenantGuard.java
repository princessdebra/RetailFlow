package com.retailflow.pos.common.tenant;

import com.retailflow.pos.common.exception.ApiException;

/**
 * For endpoints shaped like {@code /api/v1/businesses/{businessId}/...} —
 * the brief's "never trust a business_id sent from the client" rule applies
 * just as much to a URL path segment as to a request body field. This
 * doesn't use the path value to scope any query (the Hibernate tenant
 * filter already does that, transparently, from {@link TenantContext}); it
 * exists only to fail fast with a clear 403 when the path and the
 * authenticated tenant disagree, instead of letting the filter silently
 * return an empty/not-found result that would be confusing to debug.
 *
 * Call this first, before anything else, in any controller method that
 * takes a business id from the URL.
 */
public final class TenantGuard {

    private TenantGuard() {
    }

    public static void requireMatch(String pathBusinessId) {
        String actual = TenantContext.getBusinessId();
        if (actual == null || !actual.equals(pathBusinessId)) {
            throw ApiException.forbidden("This isn't your business.");
        }
    }
}
