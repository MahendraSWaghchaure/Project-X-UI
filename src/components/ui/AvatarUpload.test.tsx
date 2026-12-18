import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AvatarUpload } from './AvatarUpload';
import { MAX_PHOTO_BYTES } from '@/lib/photoValidation';

function fileOfSize(bytes: number, type: string, name = 'photo'): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe('AvatarUpload', () => {
  beforeEach(() => {
    // jsdom has no real object-URL implementation - stub it so the fetch-and-display effect works.
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects a disallowed file type client-side without ever calling the upload API', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    const onRemove = vi.fn();
    const fetchPhoto = vi.fn();

    render(
      <AvatarUpload
        hasPhoto={false}
        photoVersion={null}
        initials="AB"
        alt="Test avatar"
        fetchPhoto={fetchPhoto}
        onUpload={onUpload}
        onRemove={onRemove}
      />,
    );

    const input = screen.getByLabelText('Add photo', { selector: 'input' });
    // `applyAccept: false` - our own `validatePhotoFile` is what's under test here, not the
    // browser's native `accept`-attribute filtering (which a real OS file picker can itself be
    // bypassed by, e.g. an "All files" option, or a drag-and-drop).
    await userEvent.upload(input, fileOfSize(1024, 'application/pdf', 'doc.pdf'), { applyAccept: false });

    expect(onUpload).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Only JPEG, PNG, or WebP images are allowed');
  });

  it('rejects an oversized file client-side without ever calling the upload API', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    const onRemove = vi.fn();
    const fetchPhoto = vi.fn();

    render(
      <AvatarUpload
        hasPhoto={false}
        photoVersion={null}
        initials="AB"
        alt="Test avatar"
        fetchPhoto={fetchPhoto}
        onUpload={onUpload}
        onRemove={onRemove}
      />,
    );

    const input = screen.getByLabelText('Add photo', { selector: 'input' });
    await userEvent.upload(input, fileOfSize(MAX_PHOTO_BYTES + 1, 'image/jpeg', 'big.jpg'));

    expect(onUpload).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Photo must be 3MB or smaller');
  });

  it('uploads a valid file and shows the backend error if the upload is rejected', async () => {
    const onUpload = vi.fn().mockRejectedValue(new Error('boom'));
    const onRemove = vi.fn();
    const fetchPhoto = vi.fn();

    render(
      <AvatarUpload
        hasPhoto={false}
        photoVersion={null}
        initials="AB"
        alt="Test avatar"
        fetchPhoto={fetchPhoto}
        onUpload={onUpload}
        onRemove={onRemove}
      />,
    );

    const input = screen.getByLabelText('Add photo', { selector: 'input' });
    const goodFile = fileOfSize(1024, 'image/png', 'good.png');
    await userEvent.upload(input, goodFile);

    expect(onUpload).toHaveBeenCalledWith(goodFile);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not upload photo');
  });

  it('fetches and displays the photo as an object URL when hasPhoto is true, and revokes it on unmount', async () => {
    const blob = new Blob(['fake-bytes'], { type: 'image/png' });
    const fetchPhoto = vi.fn().mockResolvedValue(blob);

    const { unmount } = render(
      <AvatarUpload
        hasPhoto
        photoVersion="2026-12-18T00:00:00Z"
        initials="AB"
        alt="Test avatar"
        fetchPhoto={fetchPhoto}
        onUpload={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    await waitFor(() => expect(fetchPhoto).toHaveBeenCalled());
    const img = await screen.findByRole('img', { name: 'Test avatar' });
    expect(img).toHaveAttribute('src', 'blob:mock-url');
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('offers remove only when a photo exists, and surfaces a remove failure', async () => {
    const fetchPhoto = vi.fn().mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
    const onRemove = vi.fn().mockRejectedValue(new Error('nope'));

    render(
      <AvatarUpload
        hasPhoto
        photoVersion="v1"
        initials="AB"
        alt="Test avatar"
        fetchPhoto={fetchPhoto}
        onUpload={vi.fn()}
        onRemove={onRemove}
      />,
    );

    const removeButton = await screen.findByRole('button', { name: 'Remove photo' });
    await userEvent.click(removeButton);

    expect(onRemove).toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not remove photo');
  });

  it('does not render a remove button when there is no photo', () => {
    render(
      <AvatarUpload
        hasPhoto={false}
        photoVersion={null}
        initials="AB"
        alt="Test avatar"
        fetchPhoto={vi.fn()}
        onUpload={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument();
  });
});
