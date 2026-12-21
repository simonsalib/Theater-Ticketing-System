'use client';
import React from 'react';
import Link from 'next/link';
import { FiClock, FiCreditCard, FiRefreshCw } from 'react-icons/fi';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCountdown, secondsUntil } from '@/utils/countdown';
import { getUnpaidBookingEventId, type UnpaidBooking } from '@/utils/unpaidBooking';
import type { Event } from '@/types/event';

interface PendingPaymentNoticesProps {
  bookings: UnpaidBooking[];
  now: number;
  events: Event[];
  /** True when the check for unpaid bookings itself failed. */
  checkFailed: boolean;
  onRetry: () => void;
}

/** One reminder for each booking that still has to be paid, with the time left, or a retry when the check failed. */
const PendingPaymentNotices: React.FC<PendingPaymentNoticesProps> = ({ bookings, now, events, checkFailed, onRetry }) => {
  const { t } = useLanguage();

  if (bookings.length === 0 && !checkFailed) return null;

  return (
    <div className="hp-pay-wrap">
      {bookings.map((booking) => {
        const eventId = getUnpaidBookingEventId(booking);
        const title =
          (typeof booking.eventId === 'object' && booking.eventId.title) ||
          events.find((event) => event._id === eventId)?.title ||
          t('events.paymentTickets');
        return (
          <div key={booking._id} className="hp-pay" role="status">
            <FiCreditCard className="hp-pay-icon" aria-hidden="true" />
            <div className="hp-pay-copy">
              <strong>{t('events.paymentTitle')}</strong>
              <span>{`${title}. ${t('events.paymentDescription')}`}</span>
            </div>
            <span className="hp-pay-timer" aria-label={t('events.paymentTimeRemaining')}>
              <FiClock aria-hidden="true" />
              <span dir="ltr">{formatCountdown(secondsUntil(booking.deadline, now))}</span>
            </span>
            <Link href={`/bookings?payment=${booking._id}`} className="hp-btn hp-btn--brass">
              {t('events.paymentAction')}
            </Link>
          </div>
        );
      })}

      {checkFailed && bookings.length === 0 ? (
        <div className="hp-pay hp-pay--error" role="alert">
          <span className="hp-pay-copy">{t('events.paymentError')}</span>
          <button type="button" className="hp-btn hp-btn--line" onClick={onRetry}>
            <FiRefreshCw aria-hidden="true" /> {t('events.paymentRetry')}
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default PendingPaymentNotices;
