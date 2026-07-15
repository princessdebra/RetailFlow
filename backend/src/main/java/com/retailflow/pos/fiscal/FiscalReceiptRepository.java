package com.retailflow.pos.fiscal;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FiscalReceiptRepository extends JpaRepository<FiscalReceipt, String> {

    Optional<FiscalReceipt> findBySaleId(String saleId);

    List<FiscalReceipt> findAllBySaleIdIn(List<String> saleIds);
}
