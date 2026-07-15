package com.retailflow.pos.user;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Staff account. Extends {@link TenantEntity}: one user row belongs to
 * exactly one business — see the backend README's note on this being a
 * deliberate, stricter model than the frontend's demo (which lets one
 * identity access two businesses to show off the switcher).
 *
 * {@code email} carries a column-level NOT NULL but its actual uniqueness
 * constraint is global (V1 migration's {@code uq_users_email}), not scoped
 * by business_id like everything else here — see the README for why.
 *
 * {@code name} and {@code passwordHash} are nullable (V3 migration) — an
 * invited-but-not-yet-accepted employee has neither yet.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "users")
public class User extends TenantEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @Column(name = "name")
    private String name;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private UserStatus status = UserStatus.active;

    public boolean isActive() {
        return status == UserStatus.active;
    }
}
