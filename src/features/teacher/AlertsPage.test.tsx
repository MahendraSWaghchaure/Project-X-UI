import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AlertsPage } from './TeacherPages';
import { listMyAlerts, saveAttendanceBulk } from '@/lib/api/attendance';
import { useAuthStore } from '@/lib/authStore';
import { daysAgoIst, todayIst } from '@/lib/dates';
import { toast } from '@/lib/toastStore';
import type { TeacherAlert } from '@/types/attendance';

vi.mock('@/lib/api/attendance', () => ({
  listMyAlerts: vi.fn(),
  saveAttendanceBulk: vi.fn(),
  listMyClassrooms: vi.fn().mockResolvedValue([]),
}));

const alertFor = (date: string): TeacherAlert => ({
  arrivalId: 5,
  studentId: 21,
  studentName: 'Asha Verma',
  classroomId: 9,
  classroomName: '5-A',
  droppedAt: `${date}T03:00:00Z`,
  date,
  driverName: 'Ravi',
  vehicleNo: 'MH12AB1234',
});

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AlertsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AlertsPage mark present', () => {
  beforeEach(() => {
    useAuthStore.setState({ schoolId: 4, role: 'TEACHER' });
    vi.mocked(listMyAlerts).mockReset();
    vi.mocked(saveAttendanceBulk).mockReset();
  });

  it('marks the student present and the alert goes away', async () => {
    const today = todayIst();
    vi.mocked(listMyAlerts).mockResolvedValueOnce([alertFor(today)]).mockResolvedValue([]);
    vi.mocked(saveAttendanceBulk).mockResolvedValue({ date: today, classroomId: 9, total: 1, inserted: 0, updated: 1, unchanged: 0 });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Mark present' }));

    await waitFor(() =>
      expect(saveAttendanceBulk).toHaveBeenCalledWith(4, {
        date: today,
        classroomId: 9,
        entries: [{ studentId: 21, status: 'PRESENT' }],
      }),
    );
    expect(await screen.findByText('No alerts')).toBeInTheDocument();
  });

  it('keeps the alert and shows an error when saving fails', async () => {
    const error = vi.spyOn(toast, 'error');
    vi.mocked(listMyAlerts).mockResolvedValue([alertFor(todayIst())]);
    vi.mocked(saveAttendanceBulk).mockRejectedValue(new Error('boom'));
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Mark present' }));

    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(screen.getByText('Asha Verma')).toBeInTheDocument();
  });

  it('points to a correction request for a past day', async () => {
    vi.mocked(listMyAlerts).mockResolvedValue([alertFor(daysAgoIst(1))]);
    renderPage();

    expect(await screen.findByText(/send a correction request/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark present' })).not.toBeInTheDocument();
  });
});
