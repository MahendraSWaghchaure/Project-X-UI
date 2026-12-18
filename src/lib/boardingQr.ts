import type { QRCodeRenderersOptions } from 'qrcode';

/**
 * Options for generating a child's boarding QR code (`ChildrenPage.tsx`'s "Boarding QR code" tab).
 *
 * Root cause of the original "looks like a QR but a real scanner can't read it" bug: the previous
 * code called `QRCode.toDataURL(token, { width: 220 })`. The `qrcode` library's renderer computes
 * a pixel `scale` from `width`, and for this token's QR version that scale is NOT a whole number
 * (e.g. ~5.95 px/module). Its pixel-fill loop then does `Math.floor((pixel - margin) / scale)` per
 * output pixel to find which module it belongs to - with a fractional scale, that floor rounds
 * DIFFERENTLY from module to module, so some modules render 5px wide and others 6px wide instead
 * of a uniform width. Verified by rendering both versions and measuring actual per-module pixel
 * run-lengths: `width: 220` produced a jittery 5/6/10/11/27/32/38/42px mix, while an integer
 * `scale` produced a clean mix of exact multiples (8/16/40/48/56/64 at `scale: 8`) with zero
 * jitter. That jitter distorts the finder patterns' exact 1:1:3:1:1 module ratio that a QR
 * decoder's grid-fitting relies on to lock onto the code - permissive pure-JS decoders (e.g. jsQR)
 * tolerate it, but it is a well-known real-world failure mode for stricter camera/hardware
 * scanners. Fix: always drive size via an integer `scale`, never `width`.
 *
 * `errorCorrectionLevel: 'H'` (30% recovery, up from the library's default 'M'/15%) costs little
 * extra for this short payload and makes the code materially more resilient to the dirt, glare,
 * creases and recompression a boarding-pass sticker or a phone screen photographed in a moving bus
 * will realistically see.
 *
 * `margin: 4` is an explicit, no-longer-implicit 4-module quiet zone - the QR spec's documented
 * minimum - so this can't silently regress and so a test can assert on it directly.
 */
export const BOARDING_QR_OPTIONS: QRCodeRenderersOptions = {
  errorCorrectionLevel: 'H',
  margin: 4,
  scale: 8,
};
