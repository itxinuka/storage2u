-- Emails collected while booking is paused, so we can notify people when it reopens.

CREATE TABLE public.booking_reopen_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX booking_reopen_signups_email_lower_idx
  ON public.booking_reopen_signups (lower(email));

CREATE INDEX booking_reopen_signups_created_at_idx
  ON public.booking_reopen_signups (created_at DESC);

ALTER TABLE public.booking_reopen_signups ENABLE ROW LEVEL SECURITY;

-- No anon/authenticated policies: inserts go through service role only.
