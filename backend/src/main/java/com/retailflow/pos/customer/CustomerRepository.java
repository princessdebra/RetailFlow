package com.retailflow.pos.customer;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, String> {
    List<Customer> findAllByBusinessIdOrderByCreatedAtDesc(String businessId);
    Optional<Customer> findByBusinessIdAndPhone(String businessId, String phone);
    boolean existsByBusinessIdAndPhone(String businessId, String phone);
}
