/**
 * Client-side mirror of the backend's `PhotoValidator` (module-people, `backend/module-people/
 * src/main/java/com/projectx/people/service/PhotoValidator.java`): 3MB cap, JPEG/PNG/WebP only.
 * Keep the two in sync if either changes - this one only saves a round trip for an obviously
 * wrong file (wrong type, too big); the backend's own magic-byte sniff + full decode stays the
 * real authority, since a client can always lie about a `File`'s declared `type`.
 */
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // 3MB, matches PhotoValidator.MAX_BYTES

export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedPhotoType = (typeof ALLOWED_PHOTO_TYPES)[number];

function isAllowedPhotoType(type: string): type is AllowedPhotoType {
  return (ALLOWED_PHOTO_TYPES as readonly string[]).includes(type);
}

/**
 * Validates a file before it's ever sent to the backend. Returns `null` if the file passes, or
 * an i18n key (under `photoUpload.*`) describing why it was rejected, for the caller to render.
 */
export function validatePhotoFile(file: File): string | null {
  if (!isAllowedPhotoType(file.type)) {
    return 'photoUpload.invalidType';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'photoUpload.tooLarge';
  }
  return null;
}
