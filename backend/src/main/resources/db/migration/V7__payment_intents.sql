-- -----------------------------------------------------------------------------
-- payment_intents — mobile-money (M-Pesa STK / Paystack) authorization records.
--
-- A tender of method 'mobile' is no longer trusted on the cashier's word. The
-- till first opens a payment_intent, pushes an STK/collect prompt to the
-- customer's phone, and only lets the sale complete once the provider's
-- callback (or, for the built-in simulator, a timed auto-confirm) flips this
-- row to 'confirmed'. Checkout then CONSUMES the intent by stamping sale_id,
-- so a confirmed prompt can back exactly one sale and never be replayed.
--
-- Unlike `payments` (immutable, written inside the sale), an intent is created
-- BEFORE the sale and mutates through its own lifecycle, so it carries
-- updated_at and extends the mutable TenantEntity base.
-- -----------------------------------------------------------------------------
CREATE TABLE payment_intents (
    id             VARCHAR(36)   NOT NULL,
    business_id    VARCHAR(36)   NOT NULL,
    provider       VARCHAR(20)   NOT NULL,
    status         VARCHAR(20)   NOT NULL,
    phone          VARCHAR(20)   NOT NULL,
    amount         DECIMAL(12,2) NOT NULL,
    -- Provider's own correlation id (Daraja CheckoutRequestID / Paystack ref).
    provider_ref   VARCHAR(64)   NULL,
    -- Customer-facing confirmation code returned on success (M-Pesa receipt).
    receipt        VARCHAR(64)   NULL,
    failure_reason VARCHAR(255)  NULL,
    -- Set once a completed sale consumes this intent; NULL while unspent.
    sale_id        VARCHAR(36)   NULL,
    -- Simulator only: the instant a pending prompt auto-confirms.
    confirm_after  DATETIME(6)   NULL,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_payment_intents_business_id (business_id),
    KEY idx_payment_intents_provider_ref (provider_ref),
    KEY idx_payment_intents_sale_id (sale_id),
    CONSTRAINT fk_payment_intents_business FOREIGN KEY (business_id) REFERENCES businesses (id),
    CONSTRAINT fk_payment_intents_sale FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE SET NULL,
    CONSTRAINT chk_payment_intents_provider CHECK (provider IN ('simulated', 'mpesa', 'paystack')),
    CONSTRAINT chk_payment_intents_status CHECK (status IN ('pending', 'confirmed', 'failed', 'expired')),
    CONSTRAINT chk_payment_intents_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
