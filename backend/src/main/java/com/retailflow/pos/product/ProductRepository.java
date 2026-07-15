package com.retailflow.pos.product;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductRepository extends JpaRepository<Product, String>, JpaSpecificationExecutor<Product> {
    Optional<Product> findByBusinessIdAndSkuIgnoreCaseAndStatus(String businessId, String sku, ProductStatus status);
    boolean existsByBusinessIdAndBarcodeAndStatus(String businessId, String barcode, ProductStatus status);
}
