import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VehicleCheckPanel, vehicleCheckProblem } from './VehicleCheckPanel';
import { getTripVehicleCheck, submitVehicleCheck } from '@/lib/api/vehicleChecks';
import { VEHICLE_CHECK_ITEMS, type VehicleCheck } from '@/types/vehicleCheck';

vi.mock('@/lib/api/vehicleChecks', () => ({ getTripVehicleCheck: vi.fn(), submitVehicleCheck: vi.fn() }));

const saved: VehicleCheck = {
  id: 5,
  schoolId: 1,
  vehicleId: 2,
  tripId: 9,
  checkDate: '2026-12-25',
  allPassed: false,
  failedItems: ['TYRES'],
  notes: 'Rear tyre worn',
  checkedAt: '2026-12-25T01:30:00Z',
};

function renderPanel() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <VehicleCheckPanel tripId={9} />
    </QueryClientProvider>,
  );
}

describe('vehicleCheckProblem', () => {
  const allOk = Object.fromEntries(VEHICLE_CHECK_ITEMS.map((i) => [i, true]));
  it('needs every item answered', () => {
    expect(vehicleCheckProblem({ BRAKES: true }, '')).toBe('incomplete');
  });
  it('needs a note when something failed', () => {
    expect(vehicleCheckProblem({ ...allOk, TYRES: false }, '  ')).toBe('notesRequired');
    expect(vehicleCheckProblem({ ...allOk, TYRES: false }, 'worn')).toBeNull();
  });
  it('accepts an all-OK check without a note', () => {
    expect(vehicleCheckProblem(allOk, '')).toBeNull();
  });
});

describe('VehicleCheckPanel', () => {
  beforeEach(() => {
    vi.mocked(getTripVehicleCheck).mockReset();
    vi.mocked(submitVehicleCheck).mockReset();
  });

  it('asks for a check, enforces the note for a problem, then shows the saved summary', async () => {
    vi.mocked(getTripVehicleCheck).mockResolvedValue(null);
    vi.mocked(submitVehicleCheck).mockResolvedValue(saved);
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Do vehicle check' }));
    const save = screen.getByRole('button', { name: 'Save check' });
    expect(save).toBeDisabled();

    for (const group of screen.getAllByRole('group')) {
      await user.click(within(group).getByRole('button', { name: 'OK' }));
    }
    await user.click(within(screen.getByRole('group', { name: 'Tyres: OK or problem' })).getByRole('button', { name: 'Problem' }));
    expect(screen.getByText('Describe the problem before saving')).toBeInTheDocument();
    expect(save).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: /what is wrong/i }), 'Rear tyre worn');
    expect(save).toBeEnabled();
    await user.click(save);

    expect(submitVehicleCheck).toHaveBeenCalledWith(9, {
      items: VEHICLE_CHECK_ITEMS.map((item) => ({ item, passed: item !== 'TYRES' })),
      notes: 'Rear tyre worn',
    });
    expect(await screen.findByText('Tyres')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Redo check' })).toBeInTheDocument();
  });

  it('pre-fills a redo with the earlier answers', async () => {
    vi.mocked(getTripVehicleCheck).mockResolvedValue(saved);
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByRole('button', { name: 'Redo check' }));
    const tyres = screen.getByRole('group', { name: 'Tyres: OK or problem' });
    expect(within(tyres).getByRole('button', { name: 'Problem' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('textbox', { name: /what is wrong/i })).toHaveValue('Rear tyre worn');
    expect(screen.getByRole('button', { name: 'Save check' })).toBeEnabled();
  });
});
