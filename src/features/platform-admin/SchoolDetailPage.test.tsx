import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SchoolDetailPage } from './SchoolDetailPage';
import { getSchoolOverview, setSchoolStatus, updateSchool } from '@/lib/api/schools';
import type { School, SchoolOverview, SchoolStatus } from '@/types/school';

vi.mock('@/lib/api/schools', () => ({ getSchoolOverview: vi.fn(), setSchoolStatus: vi.fn(), updateSchool: vi.fn() }));
vi.mock('@/lib/api/geo', () => ({
  getDistrict: vi.fn(),
  listCountries: vi.fn().mockResolvedValue([]),
  listStates: vi.fn().mockResolvedValue([]),
  listDistricts: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/components/ui/LocationPicker', () => ({ LocationPicker: () => null }));

const schoolWith = (status: SchoolStatus) =>
  ({ id: 7, name: 'Green Valley', address: '1 Main Road', city: 'Pune', status, statusReason: null, dismissalTime: '15:30:00' }) as unknown as School;
const overviewWith = (status: SchoolStatus): SchoolOverview => ({
  school: schoolWith(status),
  drivers: [],
  vehicleCount: 1,
  studentCount: 2,
  subscribedCount: 1,
  openGrievances: 0,
  recentGrievances: [],
});

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/platform-admin/schools/7']}>
        <Routes>
          <Route path="/platform-admin/schools/:id" element={<SchoolDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('SchoolDetailPage actions', () => {
  beforeEach(() => {
    for (const fn of [getSchoolOverview, setSchoolStatus, updateSchool]) vi.mocked(fn).mockReset();
  });

  it('suspends only with a reason, then shows the new status', async () => {
    vi.mocked(getSchoolOverview).mockResolvedValueOnce(overviewWith('ACTIVE')).mockResolvedValue(overviewWith('SUSPENDED'));
    vi.mocked(setSchoolStatus).mockResolvedValue(schoolWith('SUSPENDED'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    const dialog = await screen.findByRole('dialog');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Suspend' }));
    expect(setSchoolStatus).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByRole('textbox'), 'Unpaid fees');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Suspend' }));
    await waitFor(() => expect(setSchoolStatus).toHaveBeenCalledWith(7, 'SUSPENDED', 'Unpaid fees'));
    expect(await screen.findByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
  });

  it('reactivates a suspended school', async () => {
    vi.mocked(getSchoolOverview).mockResolvedValueOnce(overviewWith('SUSPENDED')).mockResolvedValue(overviewWith('ACTIVE'));
    vi.mocked(setSchoolStatus).mockResolvedValue(schoolWith('ACTIVE'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Reactivate' }));
    await waitFor(() => expect(setSchoolStatus).toHaveBeenCalledWith(7, 'ACTIVE'));
    expect(await screen.findByRole('button', { name: 'Suspend' })).toBeInTheDocument();
  });

  it('edits the school without losing its dismissal time, and reloads the page data', async () => {
    vi.mocked(getSchoolOverview).mockResolvedValue(overviewWith('ACTIVE'));
    vi.mocked(updateSchool).mockResolvedValue(schoolWith('ACTIVE'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog');
    const name = within(dialog).getByDisplayValue('Green Valley');
    await userEvent.clear(name);
    await userEvent.type(name, 'Green Hills');
    await userEvent.click(within(dialog).getByRole('button', { name: /Save/ }));

    await waitFor(() => expect(updateSchool).toHaveBeenCalledWith(7, expect.objectContaining({ name: 'Green Hills', dismissalTime: '15:30:00' })));
    // The school has no phone: an empty string would be rejected by the server.
    expect(vi.mocked(updateSchool).mock.calls[0][1].contactPhone).toBeUndefined();
    await waitFor(() => expect(getSchoolOverview).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
