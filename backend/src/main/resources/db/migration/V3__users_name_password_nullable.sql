-- =============================================================================
-- V3__users_name_password_nullable.sql
--
-- An "invited" employee (frontend's EmployeeStatus = 'invited') has no name
-- and no password yet — they haven't accepted anything. V1 made both
-- columns NOT NULL, which would make Module 3's employee-invite feature
-- unimplementable as designed. Relaxing both here rather than working
-- around it with placeholder data, since "no name yet" and "no password
-- yet" are the actual, honest state of an invited-but-not-accepted account.
--
-- AuthService.login() already guards against a null password_hash —
-- treats it as a normal failed-login (generic message), not a crash.
-- =============================================================================

ALTER TABLE users MODIFY COLUMN name VARCHAR(255) NULL;
ALTER TABLE users MODIFY COLUMN password_hash VARCHAR(255) NULL;
