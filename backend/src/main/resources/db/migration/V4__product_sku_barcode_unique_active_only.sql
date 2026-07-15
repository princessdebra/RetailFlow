-- =============================================================================
-- V4__product_sku_barcode_unique_active_only.sql
--
-- Real bug caught while building Module 4: V1's unique constraints on
-- (business_id, sku) and (business_id, barcode) apply regardless of
-- product status. But the frontend's actual catalog logic explicitly
-- allows re-using a SKU after the old product is archived (it only checks
-- for a conflict among ACTIVE products). As written, V1 would reject that
-- at the database level with a duplicate-key error the moment someone
-- tried to recreate a product under a SKU they'd previously archived.
--
-- MySQL has no partial/filtered unique index (unlike PostgreSQL's
-- `CREATE UNIQUE INDEX ... WHERE ...`). The standard MySQL-idiomatic
-- workaround: a STORED GENERATED column that's NULL whenever the product
-- is archived, with the unique constraint on THAT column instead — MySQL's
-- unique indexes treat multiple NULLs as distinct (non-conflicting), so
-- archived rows simply stop occupying a uniqueness slot.
-- =============================================================================

ALTER TABLE products DROP INDEX uq_products_business_sku;
ALTER TABLE products DROP INDEX uq_products_business_barcode;

ALTER TABLE products
    ADD COLUMN sku_active VARCHAR(100)
        GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN sku ELSE NULL END) STORED,
    ADD COLUMN barcode_active VARCHAR(100)
        GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN barcode ELSE NULL END) STORED;

ALTER TABLE products
    ADD UNIQUE KEY uq_products_business_sku_active (business_id, sku_active),
    ADD UNIQUE KEY uq_products_business_barcode_active (business_id, barcode_active);
