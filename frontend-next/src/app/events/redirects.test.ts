import { describe, expect, it, vi } from 'vitest';

// Like the real one, this never returns: it throws, and the message says where to.
vi.mock('next/navigation', () => ({
    redirect: (path: string): never => {
        throw new Error(`NEXT_REDIRECT ${path}`);
    },
}));

import EventsIndexPage from './page';
import PreviousEventsPage from './previous/page';

describe('retired event list pages', () => {
    it('sends /events to the homepage', () => {
        expect(() => EventsIndexPage()).toThrow('NEXT_REDIRECT /');
    });

    it('sends /events/previous to the Tarallay history', () => {
        expect(() => PreviousEventsPage()).toThrow('NEXT_REDIRECT /tarallay');
    });
});
