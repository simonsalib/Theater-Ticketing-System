import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ get: vi.fn(), auth: { user: null as null | Record<string, string>, loading: false } }));

vi.mock('@/services/api', () => ({ default: { get: mocks.get } }));
vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => ({ user: mocks.auth.user, loading: mocks.auth.loading, isAuthenticated: Boolean(mocks.auth.user) }),
}));
vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    isRTL: false,
    t: (key: string) => ({
      'events.paymentTitle': 'Complete your ticket payment',
      'events.paymentAction': 'Complete payment',
      'events.paymentBlocked': 'Complete payment first',
    })[key] || key,
  }),
}));
vi.mock('@/components/homepage/home-fonts', () => ({ displayFont: { variable: 'display' }, bodyFont: { variable: 'body' } }));

import Homepage from './page';

const event = {
  _id: 'event-1', title: 'Friday Concert', date: '2999-01-01T20:00:00.000Z', location: 'Cairo',
  ticketPrice: 100, remainingTickets: 20, totalTickets: 20, status: 'approved', hasTheaterSeating: false,
};
const otherEvent = { ...event, _id: 'event-2', title: 'Saturday Concert', date: '2999-01-02T20:00:00.000Z' };

const answerWith = (unpaid: unknown[]) =>
  mocks.get.mockImplementation((url: string) => {
    const data = url === '/event/approved' ? [event, otherEvent] : url === '/event/tarallay-history' ? [] : unpaid;
    return Promise.resolve({ data: { success: true, data } });
  });

const featuredTicket = () => screen.getByRole('heading', { name: 'Friday Concert' }).closest('article') as HTMLElement;
const listedRow = () => screen.getByRole('heading', { name: 'Saturday Concert' }).closest('li') as HTMLElement;

describe('homepage booking with a payment due', () => {
  beforeEach(() => {
    mocks.get.mockReset();
    mocks.auth.user = { _id: 'user-1', name: 'Test User', role: 'Standard User' };
    mocks.auth.loading = false;
  });

  it('shows the payment timer and switches off booking for the show that is waiting for payment', async () => {
    answerWith([{ _id: 'booking-1', eventId: 'event-1', numberOfTickets: 2, pendingExpiresAt: '2999-01-01T19:00:00.000Z' }]);

    render(<Homepage />);

    expect(await screen.findByText('Complete your ticket payment')).toBeInTheDocument();
    expect(within(screen.getByRole('status')).getByText(/Friday Concert/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Complete payment/i })).toHaveAttribute('href', '/bookings?payment=booking-1');

    expect(within(featuredTicket()).getByRole('button', { name: 'Complete payment first' })).toBeDisabled();
    expect(within(featuredTicket()).getByRole('link', { name: 'card.details' })).toBeInTheDocument();
    expect(within(listedRow()).getByRole('link', { name: 'card.bookNow' })).toHaveAttribute('href', '/bookings/new/event-2');
    expect(mocks.get).toHaveBeenCalledWith('/booking/my-bookings?unpaidOnly=true');
  });

  it('shows a separate reminder for each booking that is waiting for payment', async () => {
    answerWith([
      { _id: 'booking-1', eventId: 'event-1', status: 'pending', pendingExpiresAt: '2999-01-01T19:00:00.000Z' },
      { _id: 'booking-2', eventId: 'event-2', status: 'pending', pendingExpiresAt: '2999-01-01T19:00:00.000Z' },
    ]);

    render(<Homepage />);

    await waitFor(() => expect(screen.getAllByRole('status')).toHaveLength(2));
    expect(screen.getAllByRole('link', { name: /Complete payment/i }).map((link) => link.getAttribute('href')))
      .toEqual(['/bookings?payment=booking-1', '/bookings?payment=booking-2']);
    expect(screen.getAllByRole('button', { name: 'Complete payment first' })).toHaveLength(2);
  });

  it('allows booking again once the receipt has been uploaded', async () => {
    answerWith([{ _id: 'booking-1', status: 'pending', isReceiptUploaded: true, pendingExpiresAt: '2999-01-01T19:00:00.000Z' }]);

    render(<Homepage />);

    await waitFor(() => expect(within(featuredTicket()).getByRole('link', { name: 'card.bookNow' })).toBeInTheDocument());
    expect(screen.queryByText('Complete your ticket payment')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Complete payment first' })).not.toBeInTheDocument();
  });

  it('does not look for unpaid bookings for a guest', async () => {
    mocks.auth.user = null;
    answerWith([]);

    render(<Homepage />);

    await waitFor(() => expect(within(featuredTicket()).getByRole('link', { name: 'card.bookNow' })).toBeInTheDocument());
    expect(mocks.get).not.toHaveBeenCalledWith('/booking/my-bookings?unpaidOnly=true');
  });

  it('lists every upcoming show on the page and links "browse" to the list', async () => {
    mocks.auth.user = null;
    answerWith([]);

    render(<Homepage />);

    await waitFor(() => expect(listedRow()).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'hp.hero.browse' })).toHaveAttribute('href', '#shows');
    expect(screen.queryByRole('link', { name: 'hp.list.viewAll' })).not.toBeInTheDocument();
    expect(document.getElementById('shows')).not.toBeNull();
  });
});
