-- Removes Stripe billing. Stripe was never configured in production, and the
-- app no longer has subscription tiers: every user gets the same flat monthly
-- summary limit, enforced by claim_summary_slot() (07-global-summary-ceiling.sql).
--
-- Earlier scripts are left unchanged as a record of what already ran:
--   01 created subscription_tier/status/end_date on profiles
--   02 created get_subscription_limits()
--   03 documents the old Free/Pro/Premium tiers (now obsolete)
--   04 added stripe_customer_id/stripe_subscription_id
--   01 and 05 comments still mention the Stripe webhook; it no longer exists.
-- This script drops all of the above.
--
-- Safe on fresh installs (after 01-05) and on databases already set up.
-- Dropping these columns deletes their data permanently.

BEGIN;

DROP FUNCTION IF EXISTS public.get_subscription_limits(TEXT);

-- Indexes and CHECK constraints on these columns are dropped with them.
ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS subscription_tier,
  DROP COLUMN IF EXISTS subscription_status,
  DROP COLUMN IF EXISTS subscription_end_date,
  DROP COLUMN IF EXISTS stripe_customer_id,
  DROP COLUMN IF EXISTS stripe_subscription_id;

COMMIT;
