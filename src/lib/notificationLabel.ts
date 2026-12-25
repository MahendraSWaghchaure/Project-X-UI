import type { TFunction } from 'i18next';

/**
 * Readable title for a notification. Backend keys look like "trip.BOARDED", which map onto nested translation
 * keys; an unknown key falls back to plain words rather than showing the raw key.
 */
export function notificationLabel(t: TFunction, templateKey: string): string {
  const words = templateKey.replace(/[._]/g, ' ').toLowerCase();
  return t(`parentApp.notificationTemplate.${templateKey}`, {
    defaultValue: words.charAt(0).toUpperCase() + words.slice(1),
  });
}
