import { describe, expect, it } from 'vitest';
import { landingPathFor } from './landingPath';

describe('landingPathFor', () => {
    it('sends scanners and admins to their own start page', () => {
        expect(landingPathFor('Scanner')).toBe('/scanner');
        expect(landingPathFor('System Admin')).toBe('/admin/events');
    });

    it('sends everyone else to the homepage', () => {
        expect(landingPathFor('Standard User')).toBe('/');
        expect(landingPathFor('Organizer')).toBe('/');
        expect(landingPathFor(undefined)).toBe('/');
        expect(landingPathFor(null)).toBe('/');
    });
});
