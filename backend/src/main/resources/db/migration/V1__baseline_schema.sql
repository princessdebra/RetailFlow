-- =============================================================================
-- V1__baseline_schema.sql
-- RetailFlow POS — baseline schema.
--
-- Conventions:
--   * Every PK/FK is VARCHAR(36) (UUID), matching BaseEntity's String id.
--   * Every business-owned table carries business_id VARCHAR(36) NOT NULL with
--     an FK to businesses.id — the multi-tenancy non-negotiable. Hibernate's
--     tenant filter (see TenantEntity) relies on this column existing
--     directly on the filtered entity, not reached via a join.
--   * Money columns are DECIMAL(12,2) — never FLOAT/DOUBLE, to avoid
--     floating-point rounding errors in totals.
--   * Status/type/method "enum-like" columns are VARCHAR + CHECK (...) IN (...)
--     rather than native MySQL ENUM, so Hibernate enum mapping stays simple
--     and adding a new value later is an ALTER ... DROP/ADD CONSTRAINT, not
--     a full column type change.
--   * utf8mb4 throughout for full Unicode (emoji product placeholders,
--     non-Latin business names) and InnoDB for FK + transaction support.
-- =============================================================================

SET default_storage_engine = INNODB;

-- -----------------------------------------------------------------------------
-- businesses — the tenant itself. Not tenant-scoped (it IS the tenant).
-- -----------------------------------------------------------------------------
CREATE TABLE businesses (
    id               VARCHAR(36)        NOT NULL,
    name             VARCHAR(255)    NOT NULL,
    type             VARCHAR(100)    NOT NULL,
    currency         VARCHAR(3)      NOT NULL DEFAULT 'USD',
    tax_rate         DECIMAL(6,4)    NOT NULL DEFAULT 0.0000,
    logo_text        VARCHAR(4)      NOT NULL DEFAULT '',
    -- Per-business custom product fields (Module 4/10): JSON array of
    -- {key, label, type, required}. Validated at the application layer —
    -- MySQL JSON columns only guarantee well-formed JSON, not a schema.
    attribute_schema JSON            NULL,
    created_at       DATETIME(6)     NOT NULL,
    updated_at       DATETIME(6)     NOT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- roles — fixed lookup table for the four system roles. Global, not
-- tenant-scoped. Seeded below; the brief's permission matrix (Section 3)
-- maps 1:1 to these four codes.
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id    VARCHAR(36)      NOT NULL,
    code  VARCHAR(30)   NOT NULL,
    label VARCHAR(50)   NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO roles (id, code, label) VALUES
    ('00000000-0000-0000-0000-000000000001', 'OWNER',           'Owner'),
    ('00000000-0000-0000-0000-000000000002', 'MANAGER',         'Manager'),
    ('00000000-0000-0000-0000-000000000003', 'CASHIER',         'Cashier'),
    ('00000000-0000-0000-0000-000000000004', 'INVENTORY_CLERK', 'Inventory Clerk');

-- -----------------------------------------------------------------------------
-- users — staff accounts. business_id NOT NULL: one user row = one business.
--
-- NOTE ON A FRONTEND/BACKEND MODELING DIFFERENCE: the frontend mock seeds one
-- demo identity (Amara) with access to TWO businesses, to demo the business
-- switcher without building a join table. This schema follows the brief's
-- stricter, simpler model instead — one user belongs to exactly one business,
-- matching "JWT payload carries business_id and role" (singular). If
-- multi-business staff membership becomes a real requirement, add a
-- `user_businesses` join table later; don't widen this table to a list.
--
-- email is UNIQUE GLOBALLY (not per-business): login is by email + password
-- alone, with no tenant selector, so email must resolve to exactly one user
-- across the whole platform. This is the one deliberate exception to "scope
-- uniqueness per business" — that rule (per the brief) targets business DATA
-- like SKUs and customer phone numbers, not platform login credentials.
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id            VARCHAR(36)      NOT NULL,
    business_id   VARCHAR(36)      NOT NULL,
    role_id       VARCHAR(36)      NOT NULL,
    name          VARCHAR(255)  NOT NULL,
    email         VARCHAR(255)  NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    status        VARCHAR(20)   NOT NULL DEFAULT 'active',
    created_at    DATETIME(6)   NOT NULL,
    updated_at    DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_business_id (business_id),
    CONSTRAINT fk_users_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id),
    CONSTRAINT chk_users_status CHECK (status IN ('active', 'invited', 'inactive'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- categories — one level of nesting (parent_id self-referential).
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
    id          VARCHAR(36)      NOT NULL,
    business_id VARCHAR(36)      NOT NULL,
    name        VARCHAR(255)  NOT NULL,
    parent_id   VARCHAR(36)      NULL,
    created_at  DATETIME(6)   NOT NULL,
    updated_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_categories_business_id (business_id),
    KEY idx_categories_parent_id (parent_id),
    UNIQUE KEY uq_categories_business_parent_name (business_id, parent_id, name),
    CONSTRAINT fk_categories_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- products — soft-delete only (status), never hard-deleted once it may have
-- sales history. attributes is the flexible per-product custom-field bag,
-- keyed by the business's attribute_schema.
-- -----------------------------------------------------------------------------
CREATE TABLE products (
    id             VARCHAR(36)      NOT NULL,
    business_id    VARCHAR(36)      NOT NULL,
    sku            VARCHAR(100)  NOT NULL,
    barcode        VARCHAR(100)  NULL,
    name           VARCHAR(255)  NOT NULL,
    category_id    VARCHAR(36)      NULL,
    cost_price     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    selling_price  DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    reorder_level  INT           NOT NULL DEFAULT 0,
    attributes     JSON          NULL,
    status         VARCHAR(20)   NOT NULL DEFAULT 'active',
    image_emoji    VARCHAR(8)    NOT NULL DEFAULT '📦',
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_products_business_id (business_id),
    KEY idx_products_name (name),
    KEY idx_products_category_id (category_id),
    UNIQUE KEY uq_products_business_sku (business_id, sku),
    UNIQUE KEY uq_products_business_barcode (business_id, barcode),
    CONSTRAINT fk_products_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT chk_products_price CHECK (selling_price >= cost_price),
    CONSTRAINT chk_products_reorder CHECK (reorder_level >= 0),
    CONSTRAINT chk_products_status CHECK (status IN ('active', 'archived'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- inventory — DENORMALIZED current stock level, one row per product.
--
-- DELIBERATE DEVIATION FROM THE FRONTEND MOCK: the frontend always derives
-- onHand by summing every ledger transaction for a product, which is fine
-- against a few dozen seeded rows but would not hold up at the brief's
-- stated scale (100,000+ sales records per tenant "without query
-- degradation"). This table is the fast-read source of truth for "how much
-- is on hand right now"; inventory_transactions remains the immutable,
-- complete history. Both are updated together, in the same DB transaction,
-- every time stock changes — see InventoryService in Module 5.
-- -----------------------------------------------------------------------------
CREATE TABLE inventory (
    id          VARCHAR(36)      NOT NULL,
    business_id VARCHAR(36)      NOT NULL,
    product_id  VARCHAR(36)      NOT NULL,
    on_hand     INT           NOT NULL DEFAULT 0,
    updated_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_inventory_business_id (business_id),
    UNIQUE KEY uq_inventory_product (product_id),
    CONSTRAINT fk_inventory_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT chk_inventory_on_hand CHECK (on_hand >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- inventory_transactions — the append-only audit ledger. Rows are never
-- updated or deleted by the application after insert.
-- -----------------------------------------------------------------------------
CREATE TABLE inventory_transactions (
    id                VARCHAR(36)      NOT NULL,
    business_id       VARCHAR(36)      NOT NULL,
    product_id        VARCHAR(36)      NOT NULL,
    type              VARCHAR(20)   NOT NULL,
    quantity_delta    INT           NOT NULL,
    reason            VARCHAR(30)   NULL,
    note              VARCHAR(500)  NULL,
    reference         VARCHAR(255)  NULL,
    performed_by      VARCHAR(36)      NOT NULL,
    performed_by_name VARCHAR(255)  NOT NULL,
    created_at        DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_inventory_tx_business_id (business_id),
    KEY idx_inventory_tx_product_id (product_id),
    KEY idx_inventory_tx_created_at (created_at),
    CONSTRAINT fk_inventory_tx_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_inventory_tx_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT fk_inventory_tx_user FOREIGN KEY (performed_by) REFERENCES users (id),
    CONSTRAINT chk_inventory_tx_type CHECK (type IN ('receipt', 'adjustment', 'sale', 'po_receipt')),
    CONSTRAINT chk_inventory_tx_reason CHECK (
        reason IS NULL OR reason IN ('damaged', 'expired', 'theft_or_loss', 'correction', 'other')
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- customers
-- -----------------------------------------------------------------------------
CREATE TABLE customers (
    id             VARCHAR(36)      NOT NULL,
    business_id    VARCHAR(36)      NOT NULL,
    name           VARCHAR(255)  NOT NULL,
    phone          VARCHAR(30)   NOT NULL,
    email          VARCHAR(255)  NULL,
    loyalty_points INT           NOT NULL DEFAULT 0,
    total_spent    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    visit_count    INT           NOT NULL DEFAULT 0,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_customers_business_id (business_id),
    UNIQUE KEY uq_customers_business_phone (business_id, phone),
    CONSTRAINT fk_customers_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT chk_customers_loyalty CHECK (loyalty_points >= 0),
    CONSTRAINT chk_customers_spent CHECK (total_spent >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- suppliers
-- -----------------------------------------------------------------------------
CREATE TABLE suppliers (
    id           VARCHAR(36)      NOT NULL,
    business_id  VARCHAR(36)      NOT NULL,
    name         VARCHAR(255)  NOT NULL,
    contact_name VARCHAR(255)  NULL,
    phone        VARCHAR(30)   NULL,
    email        VARCHAR(255)  NULL,
    created_at   DATETIME(6)   NOT NULL,
    updated_at   DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_suppliers_business_id (business_id),
    CONSTRAINT fk_suppliers_business FOREIGN KEY (business_id) REFERENCES businesses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- purchase_orders — status flow draft -> sent -> received -> closed,
-- enforced at the application layer (PurchaseOrderService), not by a DB
-- trigger, so the allowed-transition table stays easy to read and change.
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_orders (
    id          VARCHAR(36)      NOT NULL,
    business_id VARCHAR(36)      NOT NULL,
    supplier_id VARCHAR(36)      NOT NULL,
    status      VARCHAR(20)   NOT NULL DEFAULT 'draft',
    notes       VARCHAR(1000) NULL,
    created_at  DATETIME(6)   NOT NULL,
    updated_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_po_business_id (business_id),
    KEY idx_po_supplier_id (supplier_id),
    CONSTRAINT fk_po_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
    CONSTRAINT chk_po_status CHECK (status IN ('draft', 'sent', 'received', 'closed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- purchase_order_items
-- business_id is denormalized here (reachable via purchase_order_id) so the
-- Hibernate tenant filter — which expects a direct business_id column on
-- every filtered entity — applies without needing a join.
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_order_items (
    id                 VARCHAR(36)      NOT NULL,
    business_id        VARCHAR(36)      NOT NULL,
    purchase_order_id  VARCHAR(36)      NOT NULL,
    product_id         VARCHAR(36)      NOT NULL,
    quantity           INT           NOT NULL,
    unit_cost          DECIMAL(12,2) NOT NULL,
    received_quantity  INT           NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_poi_business_id (business_id),
    KEY idx_poi_po_id (purchase_order_id),
    KEY idx_poi_product_id (product_id),
    CONSTRAINT fk_poi_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_poi_po FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_poi_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT chk_poi_quantity CHECK (quantity > 0),
    CONSTRAINT chk_poi_unit_cost CHECK (unit_cost >= 0),
    CONSTRAINT chk_poi_received CHECK (received_quantity >= 0 AND received_quantity <= quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- sales — the header row for a completed checkout. Immutable once created;
-- there is no "edit a sale" operation anywhere in the product.
-- -----------------------------------------------------------------------------
CREATE TABLE sales (
    id                   VARCHAR(36)      NOT NULL,
    business_id          VARCHAR(36)      NOT NULL,
    receipt_no           VARCHAR(50)   NOT NULL,
    customer_id          VARCHAR(36)      NULL,
    cashier_id           VARCHAR(36)      NOT NULL,
    order_discount_type  VARCHAR(10)   NULL,
    order_discount_value DECIMAL(12,2) NULL,
    tax_rate             DECIMAL(6,4)  NOT NULL,
    subtotal             DECIMAL(12,2) NOT NULL,
    discount_total        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_total            DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total                DECIMAL(12,2) NOT NULL,
    created_at           DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_sales_business_id (business_id),
    KEY idx_sales_created_at (created_at),
    KEY idx_sales_cashier_id (cashier_id),
    KEY idx_sales_customer_id (customer_id),
    UNIQUE KEY uq_sales_business_receipt (business_id, receipt_no),
    CONSTRAINT fk_sales_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
    CONSTRAINT fk_sales_cashier FOREIGN KEY (cashier_id) REFERENCES users (id),
    CONSTRAINT chk_sales_discount_type CHECK (order_discount_type IS NULL OR order_discount_type IN ('percent', 'fixed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- sale_items — line items, with a name/SKU snapshot so a receipt stays
-- accurate even if the product is later renamed or archived.
-- -----------------------------------------------------------------------------
CREATE TABLE sale_items (
    id                  VARCHAR(36)      NOT NULL,
    business_id         VARCHAR(36)      NOT NULL,
    sale_id             VARCHAR(36)      NOT NULL,
    product_id          VARCHAR(36)      NOT NULL,
    product_name_snapshot VARCHAR(255) NOT NULL,
    sku_snapshot        VARCHAR(100)  NOT NULL,
    unit_price          DECIMAL(12,2) NOT NULL,
    quantity            INT           NOT NULL,
    line_discount_type  VARCHAR(10)   NULL,
    line_discount_value DECIMAL(12,2) NULL,
    PRIMARY KEY (id),
    KEY idx_sale_items_business_id (business_id),
    KEY idx_sale_items_sale_id (sale_id),
    KEY idx_sale_items_product_id (product_id),
    CONSTRAINT fk_sale_items_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
    CONSTRAINT fk_sale_items_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT chk_sale_items_quantity CHECK (quantity > 0),
    CONSTRAINT chk_sale_items_discount_type CHECK (line_discount_type IS NULL OR line_discount_type IN ('percent', 'fixed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- payments — one or more tenders per sale (split payment).
-- -----------------------------------------------------------------------------
CREATE TABLE payments (
    id          VARCHAR(36)      NOT NULL,
    business_id VARCHAR(36)      NOT NULL,
    sale_id     VARCHAR(36)      NOT NULL,
    method      VARCHAR(20)   NOT NULL,
    amount      DECIMAL(12,2) NOT NULL,
    created_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_payments_business_id (business_id),
    KEY idx_payments_sale_id (sale_id),
    CONSTRAINT fk_payments_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_payments_sale FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
    CONSTRAINT chk_payments_method CHECK (method IN ('cash', 'card', 'mobile', 'transfer')),
    CONSTRAINT chk_payments_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- audit_logs — every product update, inventory change, and sales
-- transaction gets a row here, in addition to (not instead of) the
-- domain-specific immutable tables above (inventory_transactions, sales).
-- business_id is nullable to allow for rare cross-tenant/system actions;
-- everything else is scoped.
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id          VARCHAR(36)      NOT NULL,
    business_id VARCHAR(36)      NULL,
    user_id     VARCHAR(36)      NULL,
    entity_name VARCHAR(100)  NOT NULL,
    entity_id   VARCHAR(36)      NOT NULL,
    action      VARCHAR(30)   NOT NULL,
    old_values  JSON          NULL,
    new_values  JSON          NULL,
    created_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_audit_business_id (business_id),
    KEY idx_audit_entity (entity_name, entity_id),
    KEY idx_audit_created_at (created_at),
    CONSTRAINT fk_audit_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
