package com.retailflow.pos.category;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * {@code existsByBusinessIdAndParentIdAndNameIgnoreCase} relies on Spring
 * Data JPA's standard handling of a literal null argument: when parentId is
 * null, the generated query uses {@code parent_id IS NULL} rather than
 * {@code parent_id = NULL} (which would never match) — this is normal
 * Spring Data behavior, not anything special written here.
 */
@Repository
public interface CategoryRepository extends JpaRepository<Category, String> {
    List<Category> findAllByBusinessIdOrderByNameAsc(String businessId);
    boolean existsByBusinessIdAndParentIdAndNameIgnoreCase(String businessId, String parentId, String name);
}
