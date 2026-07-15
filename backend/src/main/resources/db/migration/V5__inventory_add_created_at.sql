-- =============================================================================
-- V5__inventory_add_created_at.sql
--
-- Caught while building Module 5: V1's `inventory` table has only
-- `updated_at`, no `created_at` — but BaseEntity (which every other mutable
-- tenant entity extends) requires both. Rather than hand-roll a one-off
-- entity shape just for this table, add the missing column so `Inventory`
-- can extend TenantEntity normally like everything else. (The opposite
-- problem — inventory_transactions having created_at but no updated_at —
-- is handled differently: see ImmutableEntity/ImmutableTenantEntity. That
-- one stays as-is on purpose; an updated_at on an append-only ledger row
-- would be actively misleading, implying it could ever be updated.)
-- =============================================================================

ALTER TABLE inventory
    ADD COLUMN created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) AFTER on_hand;
