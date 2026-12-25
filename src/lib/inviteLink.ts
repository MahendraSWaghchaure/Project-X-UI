import { isNativeApp } from '@/lib/native';

/**
 * The link a school or parent shares so someone can set up their account. Inside the mobile app the page origin is
 * https://localhost, which nobody else can open, so app builds use the website address from VITE_PUBLIC_SITE_URL.
 */
export function buildInviteLink(token: string): string {
  const site = isNativeApp ? import.meta.env.VITE_PUBLIC_SITE_URL : undefined;
  return `${(site || window.location.origin).replace(/\/+$/, '')}/accept-invite/${token}`;
}
