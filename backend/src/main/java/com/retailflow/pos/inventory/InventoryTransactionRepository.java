package com.retailflow.pos.inventory;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, String> {
    Page<InventoryTransaction> findAllByBusinessId(String businessId, Pageable pageable);
    Page<InventoryTransaction> findAllByBusinessIdAndProductId(String businessId, String productId, Pageable pageable);

    /**
     * One [productId, lastMovementInstant] pair per product, for the stock
     * list view. A GROUP BY aggregate rather than loading every transaction
     * for every product — the brief's NFR explicitly rules out anything
     * that degrades at 100,000+ transactions per tenant.
     */
    @Query(
        "SELECT t.productId, MAX(t.createdAt) FROM InventoryTransaction t "
        + "WHERE t.businessId = :businessId AND t.productId IN :productIds "
        + "GROUP BY t.productId"
    )
    List<Object[]> findLastMovementByProductIds(
        @Param("businessId") String businessId,
        @Param("productIds") Collection<String> productIds
    );
}
