import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/lib/authStore';
import { ComplainantPage } from './ComplainantPage';

vi.mock('@/lib/apiClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/apiClient')>()),
  apiClient: { get: vi.fn() },
}));

const summary = {
  userId: 10,
  role: 'PARENT',
  name: 'Meera Rao',
  phone: '9100000001',
  email: 'parent@home.example',
  schoolId: 4,
  schoolName: 'Greenfield School',
  children: [{ id: 1, name: 'Asha Rao', schoolName: 'Greenfield School', className: 'Grade 3 A' }],
  driver: null,
};

function renderPage(mode: 'platform' | 'school') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/users/10']}>
        <Routes>
          <Route path="/users/:userId" element={<ComplainantPage mode={mode} backTo="/grievances" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ComplainantPage', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset();
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: summary, error: null } });
    useAuthStore.setState({ schoolId: null });
  });

  it('reads the school-scoped profile for a school admin', async () => {
    useAuthStore.setState({ schoolId: 4 });
    renderPage('school');
    expect(await screen.findByRole('heading', { name: 'Meera Rao' })).toBeInTheDocument();
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/schools/4/users/10/profile-summary');
  });

  it('reads the platform-wide profile for a platform admin', async () => {
    renderPage('platform');
    expect(await screen.findByRole('heading', { name: 'Meera Rao' })).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/platform-admin/users/10/profile-summary');
  });

  it('sends nothing for a school admin without a school', () => {
    renderPage('school');
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it('shows an error message when the profile cannot be read', async () => {
    useAuthStore.setState({ schoolId: 4 });
    vi.mocked(apiClient.get).mockRejectedValue(new Error('404'));
    renderPage('school');
    expect(await screen.findByText(/could not load this profile/i)).toBeInTheDocument();
  });
});
