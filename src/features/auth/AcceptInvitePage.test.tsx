import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { acceptInvitation } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/authStore';
import type { Role } from '@/types/auth';
import { AcceptInvitePage } from './AcceptInvitePage';

vi.mock('@/lib/api/auth', () => ({ acceptInvitation: vi.fn() }));

const PASSWORD = 'Marigold-Bus-4821';

function CurrentPath() {
  return <p data-testid="path">{useLocation().pathname}</p>;
}

async function acceptAs(role: Role) {
  vi.mocked(acceptInvitation).mockResolvedValue({
    accessToken: 'access', refreshToken: 'refresh', expiresInSeconds: 900, role,
  });
  render(
    <MemoryRouter initialEntries={['/accept-invite/invite-token']}>
      <Routes>
        <Route path="/accept-invite/:token" element={<AcceptInvitePage />} />
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
  );
  const [password, confirm] = Array.from(document.querySelectorAll('input'));
  await userEvent.type(password, PASSWORD);
  await userEvent.type(confirm, PASSWORD);
  await userEvent.click(document.querySelector('button[type="submit"]') as HTMLButtonElement);
}

describe('AcceptInvitePage', () => {
  beforeEach(() => {
    vi.mocked(acceptInvitation).mockReset();
    useAuthStore.getState().clearSession();
  });

  it.each<[Role, string]>([
    ['PARENT', '/parent/complete-profile'],
    ['TEACHER', '/teacher/dashboard'],
    ['DRIVER', '/driver/dashboard'],
    ['SCHOOL_ADMIN', '/school-admin/dashboard'],
    ['PLATFORM_ADMIN', '/platform-admin/dashboard'],
  ])('sends a new %s to %s', async (role, path) => {
    await acceptAs(role);
    expect((await screen.findByTestId('path')).textContent).toBe(path);
  });
});
