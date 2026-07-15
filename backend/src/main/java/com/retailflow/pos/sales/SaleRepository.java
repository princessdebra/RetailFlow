package com.retailflow.pos.sales;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SaleRepository extends JpaRepository<Sale, String> {
    Page<Sale> findAllByBusinessId(String businessId, Pageable pageable);
    long countByBusinessId(String businessId);
    boolean existsByBusinessIdAndReceiptNo(String businessId, String receiptNo);

    /** Idempotency lookup for offline-replayed sales (V8). */
    Optional<Sale> findByBusinessIdAndClientRef(String businessId, String clientRef);

    /** Used by Module 7's purchase-history view. */
    List<Sale> findAllByBusinessIdAndCustomerIdOrderByCreatedAtDesc(String businessId, String customerId);

    /** Used by Module 9's reports — full date-range scan, not paginated. */
    List<Sale> findAllByBusinessId(String businessId);
}
