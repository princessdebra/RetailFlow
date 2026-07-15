package com.retailflow.pos.user;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * {@code findByEmail} is used by login, where no tenant is known yet —
 * {@link com.retailflow.pos.common.tenant.TenantContext} is empty at that
 * point in the request, so the Hibernate tenant filter is simply never
 * enabled for that query (see TenantFilterAspect's no-op-if-null branch).
 * No special unfiltered/native-query workaround needed.
 *
 * Every other method here runs inside an authenticated request and is
 * therefore transparently scoped to the current business.
 */
@Repository
public interface UserRepository extends JpaRepository<User, String> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findAllByBusinessIdOrderByCreatedAtAsc(String businessId);
}
