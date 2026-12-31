-- Customers may read their own rows. Booking, item, quote and ops writes go
-- through the server (service role) after Clerk checks who is signed in.
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT INSERT (clerk_user_id, email, full_name, phone) ON public.profiles TO authenticated;
GRANT UPDATE (email, full_name, phone) ON public.profiles TO authenticated;

GRANT INSERT (booking_id, profile_id, delivery_address, requested_date, time_window, status)
  ON public.delivery_requests TO authenticated;
GRANT UPDATE (delivery_address, requested_date, time_window)
  ON public.delivery_requests TO authenticated;

DROP POLICY IF EXISTS bookings_insert_own ON public.bookings;
DROP POLICY IF EXISTS bookings_update_own ON public.bookings;
DROP POLICY IF EXISTS move_in_bookings_insert_own ON public.move_in_bookings;
DROP POLICY IF EXISTS move_in_bookings_update_own ON public.move_in_bookings;
DROP POLICY IF EXISTS items_insert_own ON public.items;
DROP POLICY IF EXISTS items_update_own ON public.items;
DROP POLICY IF EXISTS items_delete_own ON public.items;
DROP POLICY IF EXISTS "Users can insert own booking items" ON public.booking_items;
DROP POLICY IF EXISTS "Users can insert own booking units" ON public.booking_units;
DROP POLICY IF EXISTS move_in_quote_requests_insert_authenticated ON public.move_in_quote_requests;

DROP POLICY IF EXISTS delivery_requests_insert_own ON public.delivery_requests;
CREATE POLICY delivery_requests_insert_own ON public.delivery_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = get_profile_id_for_clerk_user()
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = delivery_requests.booking_id
        AND b.profile_id = get_profile_id_for_clerk_user()
    )
  );

DROP POLICY IF EXISTS delivery_requests_update_own ON public.delivery_requests;
CREATE POLICY delivery_requests_update_own ON public.delivery_requests
  FOR UPDATE TO authenticated
  USING (
    profile_id = get_profile_id_for_clerk_user()
    AND status = 'pending'
  )
  WITH CHECK (
    profile_id = get_profile_id_for_clerk_user()
    AND status = 'pending'
  );
