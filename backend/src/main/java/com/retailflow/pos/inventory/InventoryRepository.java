package com.retailflow.pos.inventory;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, String> {
    Optional<Inventory> findByProductId(String productId);

    /** Bulk lookup used when listing many products at once, to avoid N+1 queries. */
    List<Inventory> findAllByProductIdIn(Collection<String> productIds);

    /**
     * Acquires a row lock (SELECT ... FOR UPDATE under InnoDB) for the
     * duration of the caller's transaction. Required for the
     * read-current-value / compute-new-value / write-back pattern in
     * InventoryService — without this, two concurrent receive/adjust calls
     * on the same product could both read the same starting onHand and
     * the second write would silently clobber the first (a classic
     * lost-update race). Chosen over an atomic single-statement UPDATE
     * specifically because it's easier to verify correct by eye without
     * being able to load-test it here.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i WHERE i.productId = :productId")
    Optional<Inventory> findByProductIdForUpdate(String productId);
}
