import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@/services/api', () => ({ default: { get: mocks.get } }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ t: (key: string) => key, isRTL: false }) }));
vi.mock('./home-fonts', () => ({ displayFont: { variable: 'display' }, bodyFont: { variable: 'body' } }));

import TarallayArchive from './TarallayArchive';

const play = (id: string, title: string, date: string) => ({ _id: id, title, date, image: `/api/v1/event/${id}/image`, status: 'approved' });
const plays = [
  play('c', 'Newest play', '2026-10-23T12:00:00.000Z'),
  play('b', 'Second play', '2025-04-09T12:00:00.000Z'),
  play('a', 'Oldest play', '2022-11-04T12:00:00.000Z'),
];

const answer = (list: unknown[]) => mocks.get.mockResolvedValue({ data: { success: true, data: list } });
const shownYear = (container: HTMLElement) => container.querySelector('.hp-archive-year')?.textContent;

describe('TarallayArchive', () => {
  beforeEach(() => {
    mocks.get.mockReset();
    // Reduced motion makes the wheel jump straight to a year, so the tests do not wait for an animation.
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts on the newest year and shows that year\'s plays whole', async () => {
    answer(plays);
    const { container } = render(<TarallayArchive />);

    await waitFor(() => expect(shownYear(container)).toBe('2026'));
    expect(screen.getByRole('button', { name: /Newest play/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Second play/ })).not.toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'tarallay.wheel.label' })).toHaveAttribute('aria-valuetext', '2026');
  });

  it('shows another year\'s plays when the wheel is turned with the buttons or the arrow keys', async () => {
    answer(plays);
    const { container } = render(<TarallayArchive />);
    await waitFor(() => expect(shownYear(container)).toBe('2026'));

    fireEvent.click(screen.getByRole('button', { name: 'tarallay.wheel.older' }));
    await waitFor(() => expect(shownYear(container)).toBe('2025'));
    expect(screen.getByRole('button', { name: /Second play/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Newest play/ })).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    await waitFor(() => expect(shownYear(container)).toBe('2022'));

    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    await waitFor(() => expect(shownYear(container)).toBe('2025'));

    fireEvent.click(screen.getByRole('button', { name: 'tarallay.wheel.newer' }));
    await waitFor(() => expect(shownYear(container)).toBe('2026'));
  });

  it('keeps turning the same way round: older from the oldest year comes back to the newest', async () => {
    answer(plays);
    const { container } = render(<TarallayArchive />);
    await waitFor(() => expect(shownYear(container)).toBe('2026'));

    const older = screen.getByRole('button', { name: 'tarallay.wheel.older' });
    fireEvent.click(older);
    await waitFor(() => expect(shownYear(container)).toBe('2025'));
    fireEvent.click(older);
    await waitFor(() => expect(shownYear(container)).toBe('2022'));
    fireEvent.click(older);
    await waitFor(() => expect(shownYear(container)).toBe('2026'));
  });

  it('opens a poster large and closes it with Escape', async () => {
    answer(plays);
    render(<TarallayArchive />);

    fireEvent.click(await screen.findByRole('button', { name: /Newest play/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Newest play' });
    expect(within(dialog).getByRole('img', { name: 'Newest play' })).toHaveAttribute('src', expect.stringContaining('/api/v1/event/c/image'));

    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('says so when there are no plays yet', async () => {
    answer([]);
    render(<TarallayArchive />);

    expect(await screen.findByText('tarallay.wheel.empty')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });
});
