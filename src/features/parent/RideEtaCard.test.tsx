import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RideEtaCard } from './RideEtaCard';
import { getMyChildEta } from '@/lib/api/tracking';
import type { RideEta } from '@/types/tracking';

vi.mock('@/lib/api/tracking', () => ({ getMyChildEta: vi.fn() }));

const base: RideEta = {
  status: 'EN_ROUTE',
  tripId: 7,
  direction: 'MORNING_PICKUP',
  routeStopId: 3,
  stopLabel: 'Main Gate',
  scheduledTime: '07:40:00',
  minutes: 8,
  stopsAway: 2,
  distanceMeters: 2400,
  locationRecordedAt: '2026-12-25T02:10:00Z',
};

function renderCard(props: Partial<Parameters<typeof RideEtaCard>[0]> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RideEtaCard childId={1} childName="Asha" {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RideEtaCard', () => {
  beforeEach(() => vi.mocked(getMyChildEta).mockReset());

  it('shows minutes, the stop and how many stops come first while the bus is on its way', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue(base);
    renderCard();
    expect(await screen.findByText('8 min')).toBeInTheDocument();
    expect(screen.getByText(/to Main Gate/)).toHaveTextContent('2 stops before yours');
    expect(screen.getByRole('link', { name: /track live/i })).toHaveAttribute('href', '/parent/track');
  });

  it('says the stop is next when no stops come first', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue({ ...base, stopsAway: 0, minutes: 1 });
    renderCard();
    expect(await screen.findByText(/your stop is next/i)).toBeInTheDocument();
  });

  it('tells the parent the bus has arrived', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue({ ...base, status: 'ARRIVED', minutes: null, stopsAway: null });
    renderCard();
    expect(await screen.findByText('The bus has reached Main Gate')).toBeInTheDocument();
  });

  it('shows the planned stop time when no trip is running, without a track link', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue({ ...base, status: 'NO_ACTIVE_TRIP', tripId: null, direction: null, minutes: null });
    renderCard();
    expect(await screen.findByText('No trip running right now.')).toBeInTheDocument();
    expect(screen.getByText('Planned at Main Gate: 07:40')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /track live/i })).not.toBeInTheDocument();
  });

  it('renders nothing for a child without a route', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue({ ...base, status: 'NO_ROUTE' });
    const { container } = renderCard();
    await vi.waitFor(() => expect(getMyChildEta).toHaveBeenCalled());
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('offers a retry when the estimate fails to load', async () => {
    vi.mocked(getMyChildEta).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(base);
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('8 min')).toBeInTheDocument();
  });

  it('can hide the track link on the Track bus screen itself', async () => {
    vi.mocked(getMyChildEta).mockResolvedValue(base);
    renderCard({ showTrackLink: false });
    expect(await screen.findByText('8 min')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
