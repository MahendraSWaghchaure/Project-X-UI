import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/authStore';
import { AppShell } from './AppShell';

/**
 * Leaflet's own panes/controls climb to z-index 1000 and aren't contained by a stacking context of
 * their own (`.leaflet-container` is `position: relative` with `z-index: auto`), so they compare
 * directly against every other positioned element on the page - a live map rendered inside <main>
 * (TrackBusPage, VehicleLiveMapModal) used to render ON TOP of the old z-50 off-canvas drawer. This
 * is the numeric floor the drawer's z-index must clear.
 */
const LEAFLET_MAX_Z_INDEX = 1000;

function fakeJwt(payload: Record<string, unknown>): string {
  return `${btoa(JSON.stringify({ alg: 'none' }))}.${btoa(JSON.stringify(payload))}.sig`;
}

function extractZIndexClass(className: string): number {
  const match = className.match(/z-\[(\d+)\]|z-(\d+)/);
  if (!match) throw new Error(`No z-index class found in "${className}"`);
  return Number(match[1] ?? match[2]);
}

describe('AppShell mobile drawer vs Leaflet z-index', () => {
  it('opens the mobile off-canvas drawer above Leaflet\'s max control z-index', async () => {
    useAuthStore.getState().setSession({
      accessToken: fakeJwt({ sub: '1', email: 'admin@example.com', schoolId: 4 }),
      refreshToken: 'refresh',
      role: 'SCHOOL_ADMIN',
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/school-admin/dashboard']}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/school-admin/dashboard" element={<div>dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: /open menu/i }));

    const drawer = screen.getByRole('dialog', { name: /sidebar/i });
    // The dialog is the `<aside>`; the z-index lives on its fixed-position wrapper (parentElement).
    const drawerWrapper = drawer.parentElement;
    expect(drawerWrapper).not.toBeNull();
    const z = extractZIndexClass(drawerWrapper!.className);
    expect(z).toBeGreaterThan(LEAFLET_MAX_Z_INDEX);

    useAuthStore.getState().clearSession();
  });
});
