'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';
import { findActiveUnpaidBookings, type UnpaidBooking } from '@/utils/unpaidBooking';

interface Person {
  _id?: string;
  role?: string;
}

/**
 * Bookings a regular user still has to pay for. While one is due, the homepage reminds them
 * and blocks booking the same show again. Other roles never have any.
 */
interface Loaded {
  userId: string | undefined;
  bookings: UnpaidBooking[];
  failed: boolean;
}

const NO_BOOKINGS: UnpaidBooking[] = [];

export function useUnpaidBookings(user: Person | null, authLoading: boolean) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const requestId = useRef(0);

  const userId = user?._id;
  const eligible = !authLoading && user?.role === 'Standard User';

  const refresh = useCallback((): Promise<void> => {
    const id = ++requestId.current; // an answer for an earlier request, or an earlier person, is dropped
    if (!eligible) return Promise.resolve();
    return api.get('/booking/my-bookings?unpaidOnly=true').then(
      (response) => {
        if (id !== requestId.current) return;
        setLoaded({ userId, bookings: findActiveUnpaidBookings(response.data?.data), failed: false });
      },
      () => {
        if (id !== requestId.current) return;
        // Keep what we already knew about this person, and say the check did not go through.
        setLoaded((previous) => ({
          userId,
          bookings: previous && previous.userId === userId ? previous.bookings : NO_BOOKINGS,
          failed: true,
        }));
      },
    );
  }, [eligible, userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // What was loaded counts only for the person who is signed in now.
  const current = eligible && loaded?.userId === userId ? loaded : null;
  const bookings = current?.bookings ?? NO_BOOKINGS;
  const checking = authLoading || (eligible && current === null);
  const failed = current?.failed ?? false;

  // Check again when the person comes back to this tab, for example after paying elsewhere.
  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  // The clock only runs while there is a countdown to show.
  const counting = bookings.length > 0;
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  const active = useMemo(() => bookings.filter((booking) => booking.deadline > now), [bookings, now]);

  return { active, checking, failed, now, refresh };
}
