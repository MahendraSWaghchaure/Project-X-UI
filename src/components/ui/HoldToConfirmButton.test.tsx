import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { HoldToConfirmButton } from './HoldToConfirmButton';

function renderButton(onConfirm = vi.fn(), disabled = false) {
  render(
    <HoldToConfirmButton onConfirm={onConfirm} hint="Hold for 2 seconds" holdingLabel="Keep holding" disabled={disabled}>
      SOS
    </HoldToConfirmButton>,
  );
  return { onConfirm, button: screen.getByRole('button', { name: 'SOS' }) };
}

describe('HoldToConfirmButton', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('fires only after the full hold, and describes how to use it', () => {
    const { onConfirm, button } = renderButton();
    expect(button).toHaveAccessibleDescription('Hold for 2 seconds');
    fireEvent.pointerDown(button);
    expect(screen.getByRole('status')).toHaveTextContent('Keep holding');
    act(() => vi.advanceTimersByTime(1999));
    expect(onConfirm).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('does nothing when released early, or when the finger slides off', () => {
    const { onConfirm, button } = renderButton();
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(1500));
    fireEvent.pointerUp(button);
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.pointerLeave(button);
    act(() => vi.advanceTimersByTime(5000));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('works from the keyboard, ignoring key auto-repeat', () => {
    const { onConfirm, button } = renderButton();
    fireEvent.keyDown(button, { key: ' ' });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(button, { key: ' ' });

    fireEvent.keyDown(button, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(500));
    fireEvent.keyUp(button, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(3000));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('cannot be triggered while disabled', () => {
    const { onConfirm, button } = renderButton(vi.fn(), true);
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(3000));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
