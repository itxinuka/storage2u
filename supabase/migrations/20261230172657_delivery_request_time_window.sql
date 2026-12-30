-- Customers choose a window for their return delivery; bookings.time_window is the pickup window.
ALTER TABLE public.delivery_requests
  ADD COLUMN IF NOT EXISTS time_window text;
