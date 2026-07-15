package com.retailflow.pos.supplier;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, String> {
    List<Supplier> findAllByBusinessIdOrderByNameAsc(String businessId);
}
