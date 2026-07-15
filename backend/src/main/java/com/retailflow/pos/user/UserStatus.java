package com.retailflow.pos.user;

/**
 * Matches the frontend's {@code EmployeeStatus}: active | invited | inactive.
 * Deliberately lowercase (unconventional for a Java enum) so
 * {@code @Enumerated(EnumType.STRING)} serializes exactly the same strings
 * the V1 migration's CHECK constraint and the frontend's TypeScript union
 * both use, with no translation layer in between.
 */
public enum UserStatus {
    active,
    invited,
    inactive
}
