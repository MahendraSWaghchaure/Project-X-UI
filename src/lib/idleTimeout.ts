/** Pure constants for the client-side idle-session timeout (no React), so the policy is unit-testable in isolation. */

/** 20 minutes of no user activity logs the user out, per the product requirement. */
export const IDLE_TIMEOUT_MS = 20 * 60 * 1000;

/** Tracked app-wide (mounted once, not per-route) so navigating the SPA alone never counts as activity. */
export const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'] as const;
