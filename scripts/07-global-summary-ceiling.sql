-- Adds a global daily ceiling on AI summaries, on top of the per-user monthly
-- limit. All users share one free-tier Gemini API key, whose quota is per
-- project, so per-user caps alone don't stop total usage from exhausting it.
--
-- Both limits are enforced here, in one SECURITY DEFINER function, so a client
-- calling the RPC directly can't skip a check or pass in a higher limit.
-- Change the constants below to adjust them; lib/summarize.ts only reads the
-- result. Safe on fresh installs (after 01-06) and on databases already set up.

-- One row per day. Days follow US Pacific time to match when Gemini's daily
-- quota resets. No policies or grants: only claim_summary_slot() touches it.
CREATE TABLE IF NOT EXISTS public.global_daily_usage (
  day DATE PRIMARY KEY,
  summaries_generated INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.global_daily_usage ENABLE ROW LEVEL SECURITY;
revoke all on public.global_daily_usage from authenticated, anon;

-- Returns 'ok' (slot reserved, both counters bumped), 'user_limit' or
-- 'global_limit'. A slot is used up even if the Gemini call then fails.
CREATE OR REPLACE FUNCTION public.claim_summary_slot()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_monthly_limit CONSTANT INTEGER := 20;
  global_daily_limit CONSTANT INTEGER := 300;
  uid UUID := auth.uid();
  current_month TEXT := TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM');
  today DATE := (NOW() AT TIME ZONE 'America/Los_Angeles')::DATE;
  user_count INTEGER;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Lock the caller's row so concurrent requests can't both pass the check.
  INSERT INTO public.usage_tracking (user_id, month_year)
  VALUES (uid, current_month)
  ON CONFLICT (user_id, month_year) DO NOTHING;

  SELECT summaries_generated INTO user_count
  FROM public.usage_tracking
  WHERE user_id = uid AND month_year = current_month
  FOR UPDATE;

  IF COALESCE(user_count, 0) >= user_monthly_limit THEN
    RETURN 'user_limit';
  END IF;

  -- Atomic check-and-increment: the update only happens while under the limit.
  INSERT INTO public.global_daily_usage AS g (day, summaries_generated)
  VALUES (today, 1)
  ON CONFLICT (day) DO UPDATE
    SET summaries_generated = g.summaries_generated + 1
    WHERE g.summaries_generated < global_daily_limit;

  IF NOT FOUND THEN
    RETURN 'global_limit';
  END IF;

  UPDATE public.usage_tracking
  SET summaries_generated = COALESCE(summaries_generated, 0) + 1
  WHERE user_id = uid AND month_year = current_month;

  RETURN 'ok';
END;
$$;

revoke execute on function public.claim_summary_slot() from public, anon;
grant execute on function public.claim_summary_slot() to authenticated;
