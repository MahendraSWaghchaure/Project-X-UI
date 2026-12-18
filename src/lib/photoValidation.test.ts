import { describe, expect, it } from 'vitest';
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES, validatePhotoFile } from './photoValidation';

function fileOfSize(bytes: number, type: string): File {
  return new File([new Uint8Array(bytes)], 'photo', { type });
}

describe('validatePhotoFile', () => {
  it.each(ALLOWED_PHOTO_TYPES)('accepts a %s file at or under the size cap', (type) => {
    expect(validatePhotoFile(fileOfSize(1024, type))).toBeNull();
    expect(validatePhotoFile(fileOfSize(MAX_PHOTO_BYTES, type))).toBeNull();
  });

  it('rejects a file one byte over the 3MB cap', () => {
    expect(validatePhotoFile(fileOfSize(MAX_PHOTO_BYTES + 1, 'image/jpeg'))).toBe('photoUpload.tooLarge');
  });

  it.each(['image/svg+xml', 'application/pdf', 'image/gif', 'text/plain', ''])(
    'rejects a disallowed type (%s) regardless of size',
    (type) => {
      expect(validatePhotoFile(fileOfSize(100, type))).toBe('photoUpload.invalidType');
    },
  );

  it('checks type before size, so a tiny wrong-type file still fails', () => {
    expect(validatePhotoFile(fileOfSize(10, 'application/pdf'))).toBe('photoUpload.invalidType');
  });
});
