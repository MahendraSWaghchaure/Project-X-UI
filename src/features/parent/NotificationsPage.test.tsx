import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NotificationsPage } from './NotificationsPage';
import { listMyNotifications, type NotificationRecord } from '@/lib/api/notifications';

vi.mock('@/lib/api/notifications', () => ({ listMyNotifications: vi.fn() }));

const record = (id: number, templateKey: string): NotificationRecord => ({
  id,
  channel: 'PUSH',
  templateKey,
  status: 'SENT',
  createdAt: '2026-12-25T03:00:00Z',
});
const pageOf = (content: NotificationRecord[], totalPages = 1) => ({
  content,
  page: 0,
  size: 20,
  totalElements: content.length,
  totalPages,
  last: totalPages === 1,
});

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <NotificationsPage />
    </QueryClientProvider>,
  );
}

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.mocked(listMyNotifications).mockReset();
  });

  it('shows readable titles, including for a key it does not know', async () => {
    vi.mocked(listMyNotifications).mockResolvedValue(pageOf([record(1, 'trip.BOARDED'), record(2, 'new.SOME_THING')]));
    renderPage();
    expect(await screen.findByText('Boarded the bus')).toBeInTheDocument();
    expect(screen.getByText('New some thing')).toBeInTheDocument();
  });

  it('asks the server for the chosen category and shows its empty message', async () => {
    vi.mocked(listMyNotifications).mockImplementation((_page, _size, category) =>
      Promise.resolve(pageOf(category === 'BUS' ? [record(1, 'geofence.ARRIVED_STOP')] : [])),
    );
    renderPage();
    expect(await screen.findByText('No notifications yet.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Bus' }));
    expect(await screen.findByText('Bus reached your stop')).toBeInTheDocument();
    expect(listMyNotifications).toHaveBeenLastCalledWith(0, 20, 'BUS');

    await userEvent.click(screen.getByRole('tab', { name: 'Payments' }));
    expect(await screen.findByText('No notifications of this kind yet.')).toBeInTheDocument();
  });

  it('shows an error with a retry', async () => {
    vi.mocked(listMyNotifications).mockRejectedValueOnce(new Error('boom')).mockResolvedValue(pageOf([record(1, 'sos.raised')]));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /retry|try again/i }));
    await waitFor(() => expect(screen.getByText('SOS alert')).toBeInTheDocument());
  });
});
