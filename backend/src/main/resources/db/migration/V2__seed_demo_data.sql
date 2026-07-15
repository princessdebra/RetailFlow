-- =============================================================================
-- V2__seed_demo_data.sql
--
-- One demo business + one demo OWNER user, so the auth flow can be tested
-- end-to-end immediately after standing up the stack. Deliberately uses the
-- SAME email and password as the frontend's mock demo account
-- (amara@meridianrx.example / demo1234) — once the frontend is pointed at
-- this real backend (NEXT_PUBLIC_USE_MOCKS=false), that demo login should
-- just work, with zero coordination needed beyond this migration existing.
--
-- The password hash below is a real BCrypt hash of "demo1234" (cost factor
-- 10, matching Spring Security's BCryptPasswordEncoder default), generated
-- and round-trip-verified with Python's bcrypt library — NOT verified
-- against Spring's own BCryptPasswordEncoder (no JVM available while
-- writing this), but BCrypt's $2a$/$2b$ format is a standard, portable
-- format; Spring's implementation reads it the same way any other does.
-- If login fails against this seed for a reason that traces back to the
-- hash itself, that's the first thing to double check.
--
-- attribute_schema is inserted as a plain JSON string literal rather than
-- via MySQL's JSON_ARRAY()/JSON_OBJECT() functions — those are MySQL-only
-- and would likely break this migration under H2 (the test-profile engine,
-- which only emulates MySQL's *syntax* dialect, not its function library).
-- A plain string literal into a JSON column is portable across both.
-- =============================================================================

INSERT INTO businesses (id, name, type, currency, tax_rate, logo_text, attribute_schema, created_at, updated_at)
VALUES (
    '10000000-0000-0000-0000-000000000001',
    'Meridian Pharmacy',
    'Pharmacy',
    'USD',
    0.0000,
    'MP',
    '[{"key":"expiry_date","label":"Expiry date","type":"date","required":true},{"key":"batch_no","label":"Batch number","type":"text","required":false}]',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
);

INSERT INTO users (id, business_id, role_id, name, email, password_hash, status, created_at, updated_at)
VALUES (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001', -- OWNER (seeded in V1)
    'Amara Okeke',
    'amara@meridianrx.example',
    '$2b$10$amTXNpRcZJK.eTyBJKsp9u2GU8.v1T9oU4833COfIGuIfsz6yPpGS', -- "demo1234"
    'active',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
);
