import { z } from 'zod';

/**
 * Client-side mirror of the server's @StrongPassword rule (backend common/validation): 8-128
 * characters and at least 4 distinct characters. The server also rejects ~47k known breached
 * passwords; that list stays server-side (too large to ship), so a password can still pass here
 * and be refused by the API, which then shows its own message.
 */
export const newPasswordSchema = z
  .string()
  .min(8, 'validation.passwordMin')
  .max(128, 'validation.passwordMax')
  .refine((v) => new Set(v).size >= 4, 'validation.passwordTooSimple');
