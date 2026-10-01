-- Locks billing columns and usage counters against direct client writes.
-- Safe to run on fresh installs (after 01-04) and on databases already set up.

-- Atomically bump one of the caller's monthly usage counters. SECURITY DEFINER so
-- clients never need write access to usage_tracking; the row is always auth.uid()'s.
CREATE OR REPLACE FUNCTION public.increment_usage(counter TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid UUID := auth.uid();
  current_month TEXT := TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM');
  new_count INTEGER;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  CASE counter
    WHEN 'notes_created' THEN
      INSERT INTO public.usage_tracking (user_id, month_year, notes_created)
      VALUES (uid, current_month, 1)
      ON CONFLICT (user_id, month_year)
      DO UPDATE SET notes_created = public.usage_tracking.notes_created + 1
      RETURNING notes_created INTO new_count;
    WHEN 'summaries_generated' THEN
      INSERT INTO public.usage_tracking (user_id, month_year, summaries_generated)
      VALUES (uid, current_month, 1)
      ON CONFLICT (user_id, month_year)
      DO UPDATE SET summaries_generated = public.usage_tracking.summaries_generated + 1
      RETURNING summaries_generated INTO new_count;
    ELSE
      RAISE EXCEPTION 'Unknown usage counter: %', counter;
  END CASE;

  RETURN new_count;
END;
$$;

revoke execute on function public.increment_usage(text) from public, anon;
grant execute on function public.increment_usage(text) to authenticated;

-- Profiles: clients may read their row and edit only non-billing columns.
-- subscription_* and stripe_* are written only by the Stripe webhook (service role).
revoke all on public.profiles from authenticated, anon;
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

-- Usage tracking: read-only for clients; counters go through increment_usage().
drop policy if exists "Users can update own usage" on public.usage_tracking;
revoke all on public.usage_tracking from authenticated, anon;
grant select on public.usage_tracking to authenticated;
