-- Empty-box delivery is a separate stop from pickup / move-in.
-- bookings.delivery_date remains the planned return date.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS own_boxes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS box_delivery_date date,
  ADD COLUMN IF NOT EXISTS box_delivery_address text;

ALTER TABLE public.move_in_bookings
  ADD COLUMN IF NOT EXISTS own_boxes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS box_delivery_date date,
  ADD COLUMN IF NOT EXISTS box_delivery_address text;

ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_box_delivery_check
  CHECK (
    (own_boxes AND box_delivery_date IS NULL AND box_delivery_address IS NULL)
    OR (
      NOT own_boxes
      AND box_delivery_date IS NOT NULL
      AND (pickup_date IS NULL OR box_delivery_date < pickup_date)
    )
  );

ALTER TABLE public.move_in_bookings
  ADD CONSTRAINT move_in_bookings_box_delivery_check
  CHECK (
    (own_boxes AND box_delivery_date IS NULL AND box_delivery_address IS NULL)
    OR (
      NOT own_boxes
      AND box_delivery_date IS NOT NULL
      AND box_delivery_date < move_in_date
    )
  );

CREATE INDEX IF NOT EXISTS bookings_box_delivery_date_idx
  ON public.bookings (box_delivery_date)
  WHERE box_delivery_date IS NOT NULL;

CREATE INDEX IF NOT EXISTS move_in_bookings_box_delivery_date_idx
  ON public.move_in_bookings (box_delivery_date)
  WHERE box_delivery_date IS NOT NULL;
