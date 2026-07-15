-- -----------------------------------------------------------------------------
-- fiscal_receipts — the tax-authority signature for a sale (KRA eTIMS in KE,
-- FIRS in NG). One row per sale.
--
-- Every completed sale is submitted to a fiscal device/service which signs it
-- and returns a control code, a signature, and a verification URL (rendered as
-- a QR on the receipt so a customer — or an auditor — can confirm it on the
-- authority's portal). The built-in simulator signs locally so this works with
-- no credentials; a live deployment points at the real eTIMS/FIRS endpoint.
--
-- Kept separate from `sales` (rather than more columns on it) because a sale is
-- immutable but its fiscal state can change — a signature that failed while the
-- device was unreachable can be retried — so this extends the mutable
-- TenantEntity base (business_id + updated_at).
-- -----------------------------------------------------------------------------
CREATE TABLE fiscal_receipts (
    id             VARCHAR(36)   NOT NULL,
    business_id    VARCHAR(36)   NOT NULL,
    sale_id        VARCHAR(36)   NOT NULL,
    provider       VARCHAR(20)   NOT NULL,
    status         VARCHAR(20)   NOT NULL,
    -- Authority control number (eTIMS CU Invoice No / FIRS IRN).
    control_code   VARCHAR(120)  NULL,
    -- Signing control-unit id (eTIMS SCU ID).
    scu_id         VARCHAR(64)   NULL,
    -- Cryptographic receipt signature returned by the device.
    signature      VARCHAR(255)  NULL,
    -- URL encoded into the receipt QR for public verification.
    qr_url         VARCHAR(512)  NULL,
    signed_at      DATETIME(6)   NULL,
    failure_reason VARCHAR(255)  NULL,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fiscal_receipts_sale (sale_id),
    KEY idx_fiscal_receipts_business_id (business_id),
    CONSTRAINT fk_fiscal_receipts_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_fiscal_receipts_sale FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
    CONSTRAINT chk_fiscal_receipts_provider CHECK (provider IN ('simulated', 'etims', 'firs')),
    CONSTRAINT chk_fiscal_receipts_status CHECK (status IN ('signed', 'failed', 'pending'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
