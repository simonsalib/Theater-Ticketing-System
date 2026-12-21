'use client';
import { useEffect, useState } from 'react';
import api from '@/services/api';
import type { Event } from '@/types/event';

interface HistoryResponse {
  success?: boolean;
  data?: Event[];
}

/** The theater team's own plays, newest first. null while loading, an empty list when there are none or the request failed. */
export function useTarallayPlays(): Event[] | null {
  const [plays, setPlays] = useState<Event[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get<HistoryResponse | Event[]>('/event/tarallay-history')
      .then((response) => {
        if (cancelled) return;
        const body = response.data;
        const list = Array.isArray(body) ? body : body.success ? body.data : undefined;
        setPlays(Array.isArray(list) ? list : []);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Error fetching Tarallay history:', error);
        setPlays([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return plays;
}
