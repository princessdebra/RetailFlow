package com.retailflow.pos.customer;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * {@code phone} is unique per business (V1's {@code uq_customers_business_phone}).
 * {@code loyaltyPoints}/{@code totalSpent}/{@code visitCount} are updated by
 * {@link com.retailflow.pos.sales.CheckoutService} directly (Spring DI, not
 * a REST endpoint) whenever a sale is linked to a customer — see
 * CustomerService#recordPurchase.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "customers")
public class Customer extends TenantEntity {

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "phone", nullable = false, length = 30)
    private String phone;

    @Column(name = "email")
    private String email;

    @Column(name = "loyalty_points", nullable = false)
    private Integer loyaltyPoints = 0;

    @Column(name = "total_spent", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalSpent = BigDecimal.ZERO;

    @Column(name = "visit_count", nullable = false)
    private Integer visitCount = 0;
}
