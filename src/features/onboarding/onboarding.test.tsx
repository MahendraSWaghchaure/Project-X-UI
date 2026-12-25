import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { submitInquiry } from '@/lib/api/inquiries';
import { useAuthStore } from '@/lib/authStore';
import { LoginPage } from '@/features/auth/LoginPage';
import { InviteOnlyPage } from './InviteOnlyPage';
import { RegisterPage } from './RegisterPage';
import { SchoolEnquiryPage } from './SchoolEnquiryPage';
import { WelcomePage } from './WelcomePage';

vi.mock('@/lib/api/inquiries', () => ({ submitInquiry: vi.fn() }));

function CurrentPath() {
  return <p data-testid="path">{useLocation().pathname}</p>;
}

function renderAt(path: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register/parent" element={<InviteOnlyPage audience="parent" />} />
          <Route path="/register/school" element={<SchoolEnquiryPage />} />
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const link = (name: string | RegExp) => screen.getByRole('link', { name });

describe('signed-out onboarding', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.mocked(submitInquiry).mockReset();
  });

  it('welcomes a signed-out visitor with sign in and register', () => {
    renderAt('/');
    expect(link('Sign in')).toHaveAttribute('href', '/login');
    expect(link('I’m new here')).toHaveAttribute('href', '/register');
  });

  it('skips the welcome screen for someone already signed in', () => {
    useAuthStore.setState({ role: 'DRIVER' });
    renderAt('/');
    expect(screen.getByTestId('path')).toHaveTextContent('/driver/dashboard');
  });

  it('offers registration from the sign-in page', async () => {
    renderAt('/login');
    await userEvent.click(link('Register'));
    expect(screen.getByRole('heading', { name: 'How will you use Sunju?' })).toBeInTheDocument();
  });

  it('sends each kind of newcomer to the right place', () => {
    renderAt('/register');
    expect(link(/I’m a parent/)).toHaveAttribute('href', '/register/parent');
    expect(link(/I drive my own van or bus/)).toHaveAttribute('href', '/driver/register');
    expect(link(/I work at a school/)).toHaveAttribute('href', '/register/staff');
    expect(link(/I want Sunju for my school/)).toHaveAttribute('href', '/register/school');
  });
});

describe('SchoolEnquiryPage', () => {
  beforeEach(() => {
    vi.mocked(submitInquiry).mockReset();
  });

  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Send request' }));

  async function fill() {
    await userEvent.type(screen.getByLabelText(/School name/), 'Green Valley School');
    await userEvent.type(screen.getByLabelText(/City or town/), 'Pune');
    await userEvent.type(screen.getByLabelText(/Your name/), 'Asha Rao');
    await userEvent.type(screen.getByLabelText(/Phone/), '9876543210');
  }

  it('does not send an incomplete form', async () => {
    renderAt('/register/school');
    await submit();
    expect(screen.getByLabelText(/School name/)).toHaveAttribute('aria-invalid', 'true');
    expect(submitInquiry).not.toHaveBeenCalled();
  });

  it('sends the enquiry and confirms it', async () => {
    vi.mocked(submitInquiry).mockResolvedValue(undefined);
    renderAt('/register/school');
    await fill();
    await submit();
    expect(await screen.findByRole('heading', { name: 'Request sent' })).toBeInTheDocument();
    expect(submitInquiry).toHaveBeenCalledWith({
      name: 'Asha Rao',
      contact: '9876543210',
      message: 'New school enquiry\nSchool: Green Valley School\nCity: Pune',
    });
  });

  it('keeps the form and shows an error when sending fails', async () => {
    vi.mocked(submitInquiry).mockRejectedValue(new Error('offline'));
    renderAt('/register/school');
    await fill();
    await submit();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText(/School name/)).toHaveValue('Green Valley School');
  });
});
