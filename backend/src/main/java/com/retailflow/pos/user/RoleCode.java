package com.retailflow.pos.user;

/**
 * The four system roles. Matches the frontend's {@code Role} union exactly
 * (OWNER | MANAGER | CASHIER | INVENTORY_CLERK) — keep these in lockstep;
 * the frontend's role-based nav visibility and this enum's Spring Security
 * authorities are two halves of the same contract.
 */
public enum RoleCode {
    OWNER,
    MANAGER,
    CASHIER,
    INVENTORY_CLERK
}
