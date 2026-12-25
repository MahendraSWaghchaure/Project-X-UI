import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import { listRoutes } from '@/lib/api/routes';
import { listParentHelpRequests, markParentHelpHandled } from '@/lib/api/registration';
import * as api from '@/lib/api/transport';
import { useAuthStore } from '@/lib/authStore';
import type { PageResponse } from '@/types/api';
import type { Student } from '@/types/attendance';
import type { Route } from '@/types/school';
import type { TransportRequest } from '@/types/transport';
import { AddToTransport } from './AddToTransport';
import { MyTransportRequests } from './MyTransportRequests';
import { PlatformTransportRequestsPage } from './PlatformTransportRequestsPage';
import { SchoolTransportRequestsPage } from './SchoolTransportRequestsPage';

vi.mock('@/lib/api/transport');
vi.mock('@/lib/api/registration', () => ({ listParentHelpRequests: vi.fn(), markParentHelpHandled: vi.fn() }));
vi.mock('@/lib/api/routes', () => ({ listRoutes: vi.fn() }));

const request: TransportRequest = {
  id: 7,
  status: 'PENDING_PLATFORM',
  schoolId: 4,
  schoolName: 'Green Valley',
  studentId: 21,
  studentName: 'Asha Verma',
  classroomName: '5 A',
  guardianName: 'Rekha Verma',
  guardianEmail: 'rekha@example.com',
  routeId: 3,
  routeName: 'North route',
  stopName: 'Main Gate',
  vehicleId: 11,
  vehicleRegistrationNumber: 'MH14AB1234',
  inspectionValidUntil: null,
  driverId: 12,
  driverName: 'Raj Patil',
  driverLicenseExpiry: null,
  blockers: [],
  rejectionReason: null,
  createdAt: '2026-12-25T10:00:00Z',
  platformDecidedAt: null,
  schoolDecidedAt: null,
  source: 'SCHOOL',
  parentNote: null,
  homeAddress: null,
  homeLatitude: null,
  homeLongitude: null,
};

const page = (...content: TransportRequest[]): PageResponse<TransportRequest> => ({
  content,
  page: 0,
  size: 20,
  totalElements: content.length,
  totalPages: 1,
  last: true,
});

function show(ui: ReactElement) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listParentHelpRequests).mockResolvedValue({ ...page(), content: [] });
  useAuthStore.setState({ role: 'SCHOOL_ADMIN', schoolId: 4 });
});

describe('PlatformTransportRequestsPage', () => {
  it('blocks approval until the bus and driver are checked, and says what is missing', async () => {
    vi.mocked(api.listPlatformTransportRequests).mockResolvedValue(
      page({ ...request, blockers: ['VEHICLE_NOT_INSPECTED', 'DRIVER_NOT_VERIFIED'] }),
    );
    show(<PlatformTransportRequestsPage />);
    expect(await screen.findByText('The bus has not been inspected yet')).toBeInTheDocument();
    expect(button('Approve')).toBeDisabled();

    vi.mocked(api.verifyDriverAsPlatform).mockResolvedValue({} as Awaited<ReturnType<typeof api.verifyDriverAsPlatform>>);
    await userEvent.click(button('Driver documents verified'));
    expect(api.verifyDriverAsPlatform).toHaveBeenCalledWith(12, 'VERIFIED');
  });

  it('does not let a bus pass inspection without its papers and a validity date', async () => {
    vi.mocked(api.listPlatformTransportRequests).mockResolvedValue(page({ ...request, blockers: ['VEHICLE_NOT_INSPECTED'] }));
    vi.mocked(api.recordVehicleInspection).mockResolvedValue({} as Awaited<ReturnType<typeof api.recordVehicleInspection>>);
    show(<PlatformTransportRequestsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Record inspection' }));
    const dialog = within(screen.getByRole('dialog'));
    const save = dialog.getByRole('button', { name: 'Save inspection' });
    expect(save).toBeDisabled();
    await userEvent.type(dialog.getByLabelText(/Valid until/), '2099-01-31');
    expect(save).toBeDisabled();
    await userEvent.click(dialog.getByRole('checkbox'));
    await userEvent.click(save);
    expect(api.recordVehicleInspection).toHaveBeenCalledWith(
      11,
      expect.objectContaining({ passed: true, documentsVerified: true, validUntil: '2099-01-31' }),
    );
  });

  it('needs a reason to reject', async () => {
    vi.mocked(api.listPlatformTransportRequests).mockResolvedValue(page(request));
    vi.mocked(api.rejectTransportRequestAsPlatform).mockResolvedValue({ ...request, status: 'REJECTED' });
    show(<PlatformTransportRequestsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Reject' })).toBeDisabled();
    await userEvent.type(dialog.getByLabelText(/Reason/), 'Permit expired');
    await userEvent.click(dialog.getByRole('button', { name: 'Reject' }));
    expect(api.rejectTransportRequestAsPlatform).toHaveBeenCalledWith(7, 'Permit expired');
  });
});

describe('SchoolTransportRequestsPage', () => {
  it('gives the final approval and shows the invite link once', async () => {
    const pending: TransportRequest = { ...request, status: 'PENDING_SCHOOL' };
    vi.mocked(api.listSchoolTransportRequests).mockResolvedValue(page(pending));
    vi.mocked(api.approveTransportRequestAsSchool).mockResolvedValue({ request: pending, childId: 90, inviteToken: 'tok123' });
    show(<SchoolTransportRequestsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText(`${window.location.origin}/accept-invite/tok123`)).toBeInTheDocument();
    expect(api.approveTransportRequestAsSchool).toHaveBeenCalledWith(4, 7);
  });

  it('shows an error with a retry when the list cannot load', async () => {
    vi.mocked(api.listSchoolTransportRequests).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page());
    show(<SchoolTransportRequestsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No requests here')).toBeInTheDocument();
  });
});

describe('AddToTransport', () => {
  const student = { id: 21, schoolId: 4, firstName: 'Asha', guardianEmail: 'rekha@example.com', childId: null } as Student;

  it('sends a request using the details already on record', async () => {
    vi.mocked(api.listSchoolTransportRequests).mockResolvedValue(page());
    vi.mocked(api.createTransportRequest).mockResolvedValue(request);
    vi.mocked(listRoutes).mockResolvedValue([
      { id: 3, name: 'North route', active: true, stops: [{ id: 31, label: 'Main Gate' }] } as Route,
      { id: 5, name: 'Closed route', active: false, stops: [{ id: 51, label: 'Old Gate' }] } as Route,
    ]);
    show(<AddToTransport schoolId={4} student={student} />);
    await waitFor(() => expect(button('Add to school transport')).toBeEnabled());
    await userEvent.click(button('Add to school transport'));
    await waitFor(() => expect(screen.getByLabelText(/^Route/)).toBeEnabled());
    expect(screen.queryByRole('option', { name: 'Closed route' })).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText(/^Route/), '3');
    await userEvent.selectOptions(screen.getByLabelText(/^Stop/), '31');
    await userEvent.click(button('Send request'));
    expect(api.createTransportRequest).toHaveBeenCalledWith(4, {
      studentId: 21,
      routeId: 3,
      routeStopId: 31,
      guardianEmail: 'rekha@example.com',
    });
  });

  it('does not offer a second request while one is open', async () => {
    vi.mocked(api.listSchoolTransportRequests).mockResolvedValue(page(request));
    show(<AddToTransport schoolId={4} student={student} />);
    expect(await screen.findByText('Waiting for Sunju')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add to school transport' })).not.toBeInTheDocument();
  });
});

describe('requests made by a parent', () => {
  const fromParent: TransportRequest = {
    ...request,
    status: 'NEEDS_ROUTE',
    source: 'PARENT',
    routeId: null,
    routeName: null,
    stopName: null,
    parentNote: 'Mornings only',
    homeAddress: '12 Lake Road',
    homeLatitude: 18.52,
    homeLongitude: 73.85,
  };
  const stop = (id: number, label: string, latitude: number) => ({
    id,
    sequenceNumber: id,
    label,
    location: { latitude, longitude: 73.85 },
    radiusMeters: 100,
  });

  it('lets the school choose a route, offering the stop nearest to home first', async () => {
    vi.mocked(api.listSchoolTransportRequests).mockResolvedValue(page(fromParent));
    vi.mocked(listRoutes).mockResolvedValue([
      { id: 3, name: 'North route', active: true, stops: [stop(1, 'Far Gate', 18.62), stop(2, 'Near Gate', 18.53)] } as Route,
    ]);
    vi.mocked(api.chooseTransportRoute).mockResolvedValue({ ...fromParent, status: 'PENDING_PLATFORM' });
    show(<SchoolTransportRequestsPage />);
    expect(await screen.findByText('Home: 12 Lake Road')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();

    await userEvent.click(button('Choose route'));
    const send = button('Send to Sunju for checking');
    expect(send).toBeDisabled();
    await screen.findByRole('option', { name: 'North route' });
    await userEvent.selectOptions(screen.getByLabelText('Route'), '3');
    const options = within(screen.getByLabelText('Stop')).getAllByRole('option');
    expect(options[1]).toHaveTextContent('Near Gate (1.1 km from home)');
    await userEvent.selectOptions(screen.getByLabelText('Stop'), '2');
    await userEvent.click(send);
    await waitFor(() => expect(api.chooseTransportRoute).toHaveBeenCalledWith(4, 7, 3, 2));
  });

  it('shows the office messages from parents and ticks them off', async () => {
    vi.mocked(api.listSchoolTransportRequests).mockResolvedValue(page());
    vi.mocked(listParentHelpRequests).mockResolvedValue({
      ...page(),
      totalElements: 1,
      content: [{ id: 9, parentName: 'Meera', phone: '919876543210', childName: 'Asha', className: '3 A', createdAt: '2026-12-25T10:00:00Z' }],
    });
    vi.mocked(markParentHelpHandled).mockResolvedValue(undefined as never);
    show(<SchoolTransportRequestsPage />);
    expect(await screen.findByText('Asha · 3 A')).toBeInTheDocument();
    await userEvent.click(button('Done'));
    expect(markParentHelpHandled).toHaveBeenCalledWith(4, 9);
  });

  it('shows the parent what happens next, and lets them cancel', async () => {
    const mine = { id: 7, status: 'NEEDS_ROUTE', studentName: 'Asha Verma', schoolName: 'Green Valley', rejectionReason: null, createdAt: '' } as const;
    vi.mocked(api.listMyTransportRequests).mockResolvedValue([
      mine,
      { ...mine, id: 8, status: 'REJECTED', rejectionReason: 'No bus in your area' },
      { ...mine, id: 6, status: 'APPROVED', studentName: 'Ravi Verma' },
    ]);
    vi.mocked(api.cancelMyTransportRequest).mockResolvedValue({ ...mine, status: 'CANCELLED' });
    show(<MyTransportRequests />);
    expect(await screen.findByText('The school is choosing a bus and stop.')).toBeInTheDocument();
    expect(screen.getByText('Waiting for school')).toBeInTheDocument();
    expect(screen.getByText('Reason: No bus in your area')).toBeInTheDocument();
    expect(screen.queryByText('Ravi Verma')).not.toBeInTheDocument();
    await userEvent.click(button('Cancel request'));
    await waitFor(() => expect(vi.mocked(api.cancelMyTransportRequest).mock.calls[0][0]).toBe(7));
  });
});
