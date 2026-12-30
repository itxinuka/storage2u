-- Driver and delivery record for empty box drop-offs. Kept off the booking tables
-- because customers can update their own booking rows. Only ops (service role) uses it.
CREATE TABLE public.box_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  move_in_booking_id uuid UNIQUE REFERENCES public.move_in_bookings(id) ON DELETE CASCADE,
  shift_assignment_id uuid REFERENCES public.shift_assignments(id) ON DELETE SET NULL,
  delivered_at timestamptz,
  delivered_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT box_deliveries_one_booking_check
    CHECK (num_nonnulls(booking_id, move_in_booking_id) = 1)
);

CREATE INDEX box_deliveries_shift_assignment_id_idx
  ON public.box_deliveries (shift_assignment_id);

ALTER TABLE public.box_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.box_deliveries FROM anon, authenticated;
