import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import { PublicHeader } from './PublicHeader';

/** Same floor as AppShell.test.tsx - see that file's comment for why 1000 is the number to clear. */
const LEAFLET_MAX_Z_INDEX = 1000;

function extractZIndexClass(className: string): number {
  const match = className.match(/z-\[(\d+)\]|z-(\d+)/);
  if (!match) throw new Error(`No z-index class found in "${className}"`);
  return Number(match[1] ?? match[2]);
}

describe('PublicHeader mobile drawer vs Leaflet z-index', () => {
  it('opens its off-canvas drawer above Leaflet\'s max control z-index', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      </ThemeProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: /open menu/i }));

    const drawer = screen.getByRole('dialog');
    const drawerWrapper = drawer.parentElement;
    expect(drawerWrapper).not.toBeNull();
    const z = extractZIndexClass(drawerWrapper!.className);
    expect(z).toBeGreaterThan(LEAFLET_MAX_Z_INDEX);
  });
});
