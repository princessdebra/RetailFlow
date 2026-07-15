-- =============================================================================
-- V6__sales_add_name_snapshots.sql
--
-- Another frontend-contract gap caught before it could become a bug: the
-- frontend's Sale type expects both `customerName` and `cashierName`
-- directly on the sale, but V1's `sales` table only has `customer_id`
-- (nullable FK) and `cashier_id` (FK) — no denormalized names at all.
--
-- Rather than requiring a join to `customers`/`users` every time a sale is
-- read (and getting whatever that person is named TODAY, not what they
-- were named when the sale happened), apply the exact same historical-
-- accuracy reasoning already used for `sale_items.product_name_snapshot`:
-- snapshot both names at the moment of sale. A receipt should always show
-- who actually rang it up and who it was for, even if an account is later
-- renamed or removed.
--
-- customer_name is nullable (walk-in sales have no customer); cashier_name
-- is NOT NULL (every sale has an authenticated cashier). Both are safe to
-- add NOT NULL/nullable as written here since no `sales` rows exist yet
-- anywhere in this schema's history (Module 6 is the first thing to ever
-- write one).
-- =============================================================================

ALTER TABLE sales
    ADD COLUMN customer_name VARCHAR(255) NULL AFTER customer_id,
    ADD COLUMN cashier_name VARCHAR(255) NOT NULL AFTER cashier_id;
