import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { useIdleLogout } from './useIdleLogout';
import { useAuthStore } from '@/lib/authStore';
import { useToastStore } from '@/lib/toastStore';
import { IDLE_TIMEOUT_MS } from '@/lib/idleTimeout';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

function fakeJwt(payload: Record<string, unknown>): string {
  return `${btoa(JSON.stringify({ alg: 'none' }))}.${btoa(JSON.stringify(payload))}.sig`;
}

function signIn() {
  useAuthStore.getState().setSession({
    accessToken: fakeJwt({ sub: '1', email: 'parent@example.com' }),
    refreshToken: 'refresh-token',
    role: 'PARENT',
  });
}

function Harness() {
  useIdleLogout();
  return null;
}

describe('useIdleLogout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockNavigate.mockReset();
    useAuthStore.getState().clearSession();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does nothing when there is no logged-in session', () => {
    render(<Harness />);
    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS + 60_000);
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('logs out at exactly 20 minutes of inactivity, not before', () => {
    signIn();
    render(<Harness />);

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1);
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(useAuthStore.getState().accessToken).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().role).toBeNull();
    expect(useToastStore.getState().toasts.some((t) => t.tone === 'info')).toBe(true);
  });

  it('activity resets the timer, so an active user is never logged out mid-use', () => {
    signIn();
    render(<Harness />);

    // Just shy of timeout, then a real activity event - the clock should restart from here.
    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1000);
    });
    act(() => {
      window.dispatchEvent(new Event('mousemove'));
    });
    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1000);
    });
    expect(mockNavigate).not.toHaveBeenCalled();

    // Now let the full timeout elapse with no further activity.
    act(() => {
      vi.advanceTimersByTime(1000 + 1);
    });
    expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('does not log out while the session stays active via repeated keyboard/touch/scroll activity', () => {
    signIn();
    render(<Harness />);

    const events = ['keydown', 'touchstart', 'scroll', 'wheel', 'mousedown'];
    for (let i = 0; i < 5; i++) {
      act(() => {
        vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1000);
      });
      act(() => {
        window.dispatchEvent(new Event(events[i]));
      });
    }
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
