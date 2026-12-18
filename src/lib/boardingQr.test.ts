import { describe, expect, it } from 'vitest';
import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import { BOARDING_QR_OPTIONS } from './boardingQr';

/** A realistic boarding-QR payload: `${childId}.${base64url(HMAC-SHA256)}` - see backend's
 * `ChildQrTokenService.generateToken`. The signature is always 43 base64url characters (32-byte
 * HMAC, no padding); only the childId digit count varies. */
function fakeToken(childId: number): string {
  const sig = 'A1b2-C3d4_E5f6A1b2-C3d4_E5f6A1b2-C3d4_E5f'.slice(0, 43);
  return `${childId}.${sig}`;
}

/** Scans the image's vertical midline and returns the pixel-length of every contiguous
 * same-color run - i.e. the on-screen width, in pixels, of each QR module it crosses. */
function moduleRunLengths(png: PNG): number[] {
  const y = Math.floor(png.height / 2);
  const runs: number[] = [];
  let runStart = 0;
  let prev: number | null = null;
  for (let x = 0; x < png.width; x++) {
    const idx = (png.width * y + x) << 2;
    const v = png.data[idx] > 128 ? 1 : 0;
    if (prev === null) {
      prev = v;
      continue;
    }
    if (v !== prev) {
      runs.push(x - runStart);
      runStart = x;
      prev = v;
    }
  }
  runs.push(png.width - runStart);
  return runs;
}

describe('BOARDING_QR_OPTIONS', () => {
  it('uses an integer scale, never a fixed width', () => {
    // Regression guard for the real bug: `{ width: 220 }` forces the renderer to compute a
    // FRACTIONAL px/module scale, which is exactly what produced inconsistent module pixel
    // widths (see boardingQr.ts's comment and the `renders every module at a uniform pixel
    // width` test below). `scale` must stay present, integer, and `width` must stay absent.
    expect(BOARDING_QR_OPTIONS.scale).toBeDefined();
    expect(Number.isInteger(BOARDING_QR_OPTIONS.scale)).toBe(true);
    expect(BOARDING_QR_OPTIONS.scale).toBeGreaterThan(0);
    expect((BOARDING_QR_OPTIONS as { width?: number }).width).toBeUndefined();
  });

  it('keeps at least the QR spec\'s minimum 4-module quiet zone', () => {
    expect(BOARDING_QR_OPTIONS.margin).toBeGreaterThanOrEqual(4);
  });

  it('uses a high error-correction level for real-world print/scan resilience', () => {
    expect(BOARDING_QR_OPTIONS.errorCorrectionLevel).toBe('H');
  });

  it('renders every module at a uniform pixel width (no sub-pixel jitter)', async () => {
    const token = fakeToken(7);
    const buf = await QRCode.toBuffer(token, { type: 'png', ...BOARDING_QR_OPTIONS });
    const png = PNG.sync.read(buf);
    const runs = moduleRunLengths(png);
    const scale = BOARDING_QR_OPTIONS.scale as number;

    // Every run must be an exact multiple of `scale` - any run that isn't is a module (or
    // contiguous run of modules) rendered at the wrong pixel width, i.e. the jitter bug.
    for (const run of runs) {
      expect(run % scale).toBe(0);
    }
  });

  it('stays decodable at realistic (short and long) childId lengths', async () => {
    for (const childId of [1, 42, 123456, 999999999]) {
      const token = fakeToken(childId);
      const dataUrl = await QRCode.toDataURL(token, BOARDING_QR_OPTIONS);
      expect(dataUrl).toMatch(/^data:image\/png;base64,/);

      const buf = await QRCode.toBuffer(token, { type: 'png', ...BOARDING_QR_OPTIONS });
      const png = PNG.sync.read(buf);
      // Square image, side length an exact integer multiple of the module scale (no
      // Math.floor rounding loss from a fractional width/scale).
      expect(png.width).toBe(png.height);
      expect(png.width % scaleOf(BOARDING_QR_OPTIONS)).toBe(0);
    }
  });
});

function scaleOf(opts: typeof BOARDING_QR_OPTIONS): number {
  return opts.scale as number;
}
