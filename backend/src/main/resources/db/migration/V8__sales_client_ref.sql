-- -----------------------------------------------------------------------------
-- sales.client_ref — idempotency key for offline-first checkout.
--
-- When the till loses connectivity it queues sales locally and replays them on
-- reconnect. A replay can happen even for a sale the server already committed
-- (e.g. the network dropped after the insert but before the response arrived),
-- so each queued sale carries a client-generated ref. Checkout looks it up
-- first and returns the existing sale instead of ringing it up — and inventory
-- twice — a second time.
--
-- Nullable: online sales don't need one, and MySQL's unique index treats NULLs
-- as distinct, so any number of ref-less sales coexist. The (business_id,
-- client_ref) pair is unique so a ref can't collide across the replay window,
-- and the tenant column keeps it scoped.
-- -----------------------------------------------------------------------------
ALTER TABLE sales
    ADD COLUMN client_ref VARCHAR(64) NULL AFTER receipt_no,
    ADD CONSTRAINT uq_sales_business_client_ref UNIQUE (business_id, client_ref);
