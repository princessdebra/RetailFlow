package com.retailflow.pos.user;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * Global lookup table, seeded once by V1__baseline_schema.sql with the four
 * system roles. Not tenant-scoped (does not extend TenantEntity) — every
 * business shares the same four rows. Deliberately has no audit timestamps;
 * see the V1 migration comment on why.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "roles")
public class Role {

    @Id
    @Column(name = "id", length = 36, nullable = false)
    private String id;

    @Enumerated(EnumType.STRING)
    @Column(name = "code", length = 30, nullable = false, unique = true)
    private RoleCode code;

    @Column(name = "label", length = 50, nullable = false)
    private String label;
}
