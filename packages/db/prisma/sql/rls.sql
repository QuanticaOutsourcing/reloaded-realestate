-- Row-Level Security policies for multi-tenant isolation
-- This file is applied AFTER the initial Prisma migration
-- Run with: docker exec -i reloaded_postgres psql -U reloaded -d reloaded < packages/db/prisma/sql/rls.sql
--
-- NOTE: Prisma maps the model field `tenantId` to a Postgres column literally
-- named "tenantId" (camelCase, double-quoted). All references below preserve
-- that quoting because un-quoted identifiers fold to lower-case.

-- ============================================================================
-- Helper: extract current tenant id from session variable
-- The API sets this at request start: SET LOCAL app.current_tenant_id = '<uuid>'
-- ============================================================================

CREATE OR REPLACE FUNCTION current_tenant_id()
  RETURNS UUID
  LANGUAGE SQL
  STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_tenant_id', TRUE), '')::UUID
$$;

-- ============================================================================
-- Idempotency: drop existing policies before re-creating, so this script can
-- be re-run after schema changes without "already exists" errors.
-- ============================================================================

DROP POLICY IF EXISTS tenant_isolation_properties ON properties;
DROP POLICY IF EXISTS tenant_isolation_tours      ON tours;
DROP POLICY IF EXISTS tenant_isolation_tour_views ON tour_views;
DROP POLICY IF EXISTS tenant_isolation_jobs       ON jobs;
DROP POLICY IF EXISTS tenant_isolation_invoices   ON invoices;
DROP POLICY IF EXISTS tenant_isolation_api_keys   ON api_keys;
DROP POLICY IF EXISTS tenant_isolation_users      ON users;

-- ============================================================================
-- Enable RLS on all tenant-scoped tables
-- ============================================================================

ALTER TABLE properties     ENABLE ROW LEVEL SECURITY;
ALTER TABLE tours          ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_views     ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices       ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys       ENABLE ROW LEVEL SECURITY;
ALTER TABLE users          ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Policies: tenant isolation
-- ============================================================================

-- Properties
CREATE POLICY tenant_isolation_properties ON properties
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- Tours
CREATE POLICY tenant_isolation_tours ON tours
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- Tour views (special: writes from worker can bypass via SECURITY DEFINER funcs)
CREATE POLICY tenant_isolation_tour_views ON tour_views
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tours WHERE tours.id = tour_views."tourId"
        AND tours."tenantId" = current_tenant_id()
    )
  );

-- Jobs
CREATE POLICY tenant_isolation_jobs ON jobs
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- Invoices
CREATE POLICY tenant_isolation_invoices ON invoices
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- API Keys
CREATE POLICY tenant_isolation_api_keys ON api_keys
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- Users
CREATE POLICY tenant_isolation_users ON users
  FOR ALL
  USING ("tenantId" = current_tenant_id())
  WITH CHECK ("tenantId" = current_tenant_id());

-- ============================================================================
-- Bypass for migrations and admin operations
-- ============================================================================

-- The "service" role bypasses RLS for system operations
-- Create separate Postgres users:
--   - reloaded_app    (used by api/web, RLS enforced)
--   - reloaded_admin  (used by migrations + worker, BYPASSRLS)

-- IMPORTANT: when worker writes to tour_views or updates jobs across tenants,
-- it should connect with reloaded_admin role (BYPASSRLS) NOT reloaded_app.
