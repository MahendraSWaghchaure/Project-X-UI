import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrivalsPage } from './ArrivalsPage';
import { confirmWaitingArrivals, listSchoolArrivals } from '@/lib/api/attendance';
import { useAuthStore } from '@/lib/authStore';
import { daysAgoIst } from '@/lib/dates';
import { toast } from '@/lib/toastStore';

vi.mock('@/lib/api/attendance', () => ({ listSchoolArrivals: vi.fn(), confirmWaitingArrivals: vi.fn() }));
vi.mock('@/hooks/useLiveTopic', () => ({ useLiveTopic: vi.fn() }));

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ArrivalsPage />
    </QueryClientProvider>,
  );
}

const openDialog = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Confirm all waiting' }));
  return screen.findByRole('dialog');
};

describe('ArrivalsPage confirm all waiting', () => {
  beforeEach(() => {
    useAuthStore.setState({ schoolId: 4, role: 'SCHOOL_ADMIN' });
    vi.mocked(confirmWaitingArrivals).mockReset();
    vi.mocked(listSchoolArrivals)
      .mockReset()
      .mockResolvedValue({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('asks first, then confirms and reloads the list', async () => {
    const success = vi.spyOn(toast, 'success');
    vi.mocked(confirmWaitingArrivals).mockResolvedValue({ date: '2026-12-25', confirmed: 3, classrooms: 2 });
    renderPage();
    const dialog = await openDialog();
    expect(confirmWaitingArrivals).not.toHaveBeenCalled();
    const callsBefore = vi.mocked(listSchoolArrivals).mock.calls.length;

    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark present' }));

    await waitFor(() => expect(confirmWaitingArrivals).toHaveBeenCalledWith(4));
    await waitFor(() => expect(success).toHaveBeenCalledWith('3 students marked present.'));
    await waitFor(() => expect(vi.mocked(listSchoolArrivals).mock.calls.length).toBeGreaterThan(callsBefore));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an error and keeps the dialog open when the request fails', async () => {
    const error = vi.spyOn(toast, 'error');
    vi.mocked(confirmWaitingArrivals).mockRejectedValue(new Error('boom'));
    renderPage();
    const dialog = await openDialog();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark present' }));

    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('is not offered for a past day', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: daysAgoIst(1) } });
    expect(screen.queryByRole('button', { name: 'Confirm all waiting' })).not.toBeInTheDocument();
  });
});
