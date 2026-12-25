import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, type AxiosResponse } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as api from '@/lib/api/registration';
import { useAuthStore } from '@/lib/authStore';
import { ParentRegisterPage } from './ParentRegisterPage';

vi.mock('@/lib/api/registration');
vi.mock('@/components/ui/LocationPicker', () => ({ LocationPicker: () => null }));

const asha = { id: 21, firstName: 'Asha', lastName: 'Rao', className: '3-A', available: true };
const ravi = { id: 22, firstName: 'Ravi', lastName: 'Rao', className: '1-B', available: true };

const httpError = (status: number) => new AxiosError('failed', undefined, undefined, undefined, { status, data: {} } as AxiosResponse);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const type = (label: string | RegExp, text: string) => userEvent.type(screen.getByLabelText(label), text);

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/register/parent']}>
        <Routes>
          <Route path="/register/parent" element={<ParentRegisterPage />} />
          <Route path="/parent/dashboard" element={<p>Parent home</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function toCodeStep() {
  open();
  await type('School', 'Green');
  await userEvent.click(await screen.findByRole('button', { name: /Green Valley/ }));
  await type('Your mobile number', '98765 43210');
  await userEvent.click(button('Send code'));
  await screen.findByRole('heading', { name: 'Enter the 6-digit code' });
}

async function toDetailsStep() {
  await toCodeStep();
  await type('Code', '123456');
  await userEvent.click(button('Confirm'));
  await screen.findByRole('heading', { name: 'We found your record' });
}

async function fillDetails() {
  await type('First name', 'Meera');
  await type('Last name', 'Rao');
  await type('Email', 'meera@example.com');
  await type('Password', 'Sunju#Test2026');
  await type('Address', '12 Lake Road');
}

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.getState().clearSession();
  vi.mocked(api.searchSchools).mockResolvedValue([{ id: 4, name: 'Green Valley', city: 'Pune' }]);
  vi.mocked(api.requestRegistrationCode).mockResolvedValue({ token: 'tok', expiresAt: '' });
  vi.mocked(api.verifyRegistrationCode).mockResolvedValue([asha]);
});

describe('ParentRegisterPage', () => {
  it('takes a parent from their number to a sent request', async () => {
    vi.mocked(api.completeRegistration).mockResolvedValue({ accessToken: 'a.b.c', refreshToken: 'r', expiresInSeconds: 900, role: 'PARENT' });
    await toCodeStep();
    expect(api.requestRegistrationCode).toHaveBeenCalledWith(4, '9876543210');
    expect(screen.queryByText(/Asha/)).not.toBeInTheDocument();
    await type('Code', '123456');
    await userEvent.click(button('Confirm'));

    // The only free child is ticked already; agreeing is not.
    expect(await screen.findByLabelText(/Asha Rao/)).toBeChecked();
    const consent = screen.getByLabelText(/I am the parent or guardian/);
    expect(consent).not.toBeChecked();
    await fillDetails();
    await userEvent.click(button('Send request to school'));
    expect(await screen.findByText('Please confirm this to continue.')).toBeInTheDocument();
    expect(api.completeRegistration).not.toHaveBeenCalled();

    await userEvent.click(consent);
    await userEvent.click(button('Send request to school'));
    expect(await screen.findByText('Parent home')).toBeInTheDocument();
    expect(api.completeRegistration).toHaveBeenCalledWith(
      expect.objectContaining({ token: 'tok', studentIds: [21], email: 'meera@example.com', guardianConsent: true, note: undefined }),
    );
    expect(useAuthStore.getState().role).toBe('PARENT');
  });

  it('asks which children need the bus when there is more than one, and locks those already on it', async () => {
    vi.mocked(api.verifyRegistrationCode).mockResolvedValue([asha, ravi, { ...ravi, id: 23, firstName: 'Tara', available: false }]);
    await toDetailsStep();
    expect(button('Send request to school')).toBeDisabled();
    expect(screen.getByLabelText(/Tara Rao/)).toBeDisabled();
    await userEvent.click(screen.getByLabelText(/Ravi Rao/));
    expect(button('Send request to school')).toBeEnabled();
  });

  it.each([
    [400, 'That code is not right. Check it and try again.'],
    [410, 'This code no longer works. Send a new one.'],
  ])('explains a refused code (%i)', async (status, message) => {
    vi.mocked(api.verifyRegistrationCode).mockRejectedValue(httpError(status));
    await toCodeStep();
    await type('Code', '000000');
    await userEvent.click(button('Confirm'));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('starts again when the details took too long', async () => {
    vi.mocked(api.completeRegistration).mockRejectedValue(httpError(410));
    await toDetailsStep();
    await fillDetails();
    await userEvent.click(screen.getByLabelText(/I am the parent or guardian/));
    await userEvent.click(button('Send request to school'));
    await userEvent.click(await screen.findByRole('button', { name: 'Start again' }));
    expect(screen.getByRole('heading', { name: 'Find your child' })).toBeInTheDocument();
  });

  it('passes a message to the school without saying whether the child is there', async () => {
    vi.mocked(api.askSchoolForHelp).mockResolvedValue(undefined);
    await toCodeStep();
    await userEvent.click(button('Ask the school for help'));
    await type('Your name', 'Meera');
    await type('Child’s name', 'Asha');
    await userEvent.click(button('Send to school office'));
    expect(await screen.findByRole('status')).toHaveTextContent('Sent. If Green Valley has your child on its register');
    expect(api.askSchoolForHelp).toHaveBeenCalledWith({ schoolId: 4, parentName: 'Meera', phone: '9876543210', childName: 'Asha', className: undefined });
  });

  it('will not send a code without a school or a real number', async () => {
    open();
    expect(button('Send code')).toBeDisabled();
    await type('School', 'Gr');
    expect(api.searchSchools).not.toHaveBeenCalled();
    await type('School', 'een');
    await userEvent.click(await screen.findByRole('button', { name: /Green Valley/ }));
    await type('Your mobile number', '12');
    await userEvent.click(button('Send code'));
    expect(screen.getByLabelText('Your mobile number')).toHaveAttribute('aria-invalid', 'true');
    expect(api.requestRegistrationCode).not.toHaveBeenCalled();
  });
});
