import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IScannerControls } from '@zxing/browser';
import { Button } from '@/components/ui/Button';

interface QrScannerProps {
  onScan: (token: string) => void;
  onClose: () => void;
}

/** A live camera panel that decodes a child's boarding QR code. Stops the camera stream on unmount either way. */
export function QrScanner({ onScan, onClose }: QrScannerProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState(false);

  useEffect(() => {
    let controls: IScannerControls | undefined;
    let cancelled = false;

    // The decoder is ~1.5 MB of source, so it's fetched only when a scanner actually opens rather
    // than with the driver trips page.
    import('@zxing/browser')
      .then(({ BrowserQRCodeReader }) =>
        new BrowserQRCodeReader().decodeFromVideoDevice(undefined, videoRef.current!, (result) => {
          if (result && !cancelled) {
            onScan(result.getText());
          }
        }),
      )
      .then((c) => {
        controls = c;
        // Closed while the camera was still starting: release it now instead of leaving it on.
        if (cancelled) c.stop();
      })
      .catch(() => {
        if (!cancelled) setCameraError(true);
      });

    return () => {
      cancelled = true;
      controls?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col gap-2 rounded-md border border-slate-200 p-3">
      {cameraError ? (
        <p className="text-sm text-red-600">{t('qr.cameraError')}</p>
      ) : (
        <video ref={videoRef} className="w-full max-w-sm rounded-md bg-black" muted />
      )}
      <Button variant="secondary" onClick={onClose}>
        {t('qr.closeScanner')}
      </Button>
    </div>
  );
}
