import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InquiryModal } from './InquiryModal';

vi.mock('@/lib/api/inquiries', () => ({ submitInquiry: vi.fn() }));

describe('InquiryModal quick-action gating', () => {
  it('keeps "Call us" / "Email us" disabled until the form is fully valid, then enables them', async () => {
    render(<InquiryModal open onClose={() => {}} />);

    const callButton = screen.getByRole('button', { name: /call \+91/i });
    const emailButton = screen.getByRole('button', { name: /email ejrsmse@gmail\.com/i });

    // Empty form: both gated escape-hatch actions are disabled, not merely hidden.
    expect(callButton).toBeDisabled();
    expect(emailButton).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Your name'), 'Asha Rao');
    expect(callButton).toBeDisabled();
    expect(emailButton).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Phone or email'), 'asha@example.com');
    expect(callButton).toBeDisabled();
    expect(emailButton).toBeDisabled();

    // Still invalid: message is required too.
    await userEvent.type(screen.getByLabelText('Message'), 'Please call me about the bus.');

    expect(callButton).toBeEnabled();
    expect(emailButton).toBeEnabled();
  });

  it('never gets disabled from valid back to invalid without the field changing (sanity: clearing a field re-disables)', async () => {
    render(<InquiryModal open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText('Your name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Phone or email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Message'), 'Hello there');

    const callButton = screen.getByRole('button', { name: /call \+91/i });
    expect(callButton).toBeEnabled();

    await userEvent.clear(screen.getByLabelText('Your name'));
    expect(callButton).toBeDisabled();
  });
});
