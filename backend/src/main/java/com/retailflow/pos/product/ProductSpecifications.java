package com.retailflow.pos.product;

import org.springframework.data.jpa.domain.Specification;

/**
 * Each method returns a Specification that matches everything when its
 * parameter is null/blank — callers combine them with {@code .and(...)}
 * freely without needing to branch on which filters were actually supplied.
 *
 * {@code belongsToBusiness} is technically redundant with the Hibernate
 * tenant filter (TenantEntity's @Filter already adds the identical
 * WHERE business_id = ? to every query). It's kept anyway as deliberate
 * defense-in-depth specifically because that filter's activation mechanism
 * (TenantFilterAspect's AOP ordering) is one of this project's flagged,
 * unverified risks — if the filter were ever silently inactive, this
 * explicit clause is the difference between "still correctly scoped" and
 * "a cross-tenant data leak." Both layers should always agree; if a test
 * ever shows them disagreeing, that's a sign the filter itself is broken.
 */
public final class ProductSpecifications {

    private ProductSpecifications() {
    }

    public static Specification<Product> belongsToBusiness(String businessId) {
        return (root, query, cb) -> cb.equal(root.get("businessId"), businessId);
    }

    public static Specification<Product> hasCategory(String categoryId) {
        if (categoryId == null || categoryId.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> cb.equal(root.get("categoryId"), categoryId);
    }

    public static Specification<Product> hasStatus(ProductStatus status) {
        if (status == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    /** Case-insensitive partial match against name OR sku. */
    public static Specification<Product> matchesSearch(String q) {
        if (q == null || q.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        String pattern = "%" + q.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
            cb.like(cb.lower(root.get("name")), pattern),
            cb.like(cb.lower(root.get("sku")), pattern)
        );
    }
}
