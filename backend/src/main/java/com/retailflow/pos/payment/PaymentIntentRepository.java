package com.retailflow.pos.payment;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentIntentRepository extends JpaRepository<PaymentIntent, String> {

    /**
     * Looked up from a provider webhook, which is UNAUTHENTICATED — there is no
     * tenant in scope, so the Hibernate tenant filter is inactive and this
     * resolves across all businesses by the provider's own correlation id.
     */
    Optional<PaymentIntent> findByProviderRef(String providerRef);
}
