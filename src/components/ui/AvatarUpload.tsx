import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { backendErrorMessage } from '@/lib/errorMessage';
import { ALLOWED_PHOTO_TYPES, validatePhotoFile } from '@/lib/photoValidation';

export interface AvatarUploadProps {
  /** Does the backend currently have a photo on file for this parent/child? */
  hasPhoto: boolean;
  /**
   * Any value that changes whenever the photo itself changes (e.g. the backend's
   * `photoUpdatedAt`) - needed because `hasPhoto` can stay `true` across a replace, which
   * otherwise wouldn't re-trigger the fetch-and-display effect below.
   */
  photoVersion: string | number | null | undefined;
  /** Fallback initials shown when there is no photo (or it fails to load). */
  initials: string;
  alt: string;
  /**
   * Fetches the raw photo bytes via the already-authenticated axios client (never a plain
   * `<img src>` URL - the photo endpoints require the same Bearer token as everything else).
   */
  fetchPhoto: () => Promise<Blob>;
  onUpload: (file: File) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
  /** Diameter in px. */
  size?: number;
  className?: string;
}

/**
 * Avatar with click-to-upload/replace and remove, used on the parent's own profile and on each
 * child's card (Children page). `<img src>` can't carry an Authorization header, so the photo is
 * always fetched as a blob through the authenticated API client and turned into an object URL -
 * created on mount/whenever the photo changes, revoked on unmount/replacement so it can't leak.
 */
export function AvatarUpload({
  hasPhoto,
  photoVersion,
  initials,
  alt,
  fetchPhoto,
  onUpload,
  onRemove,
  size = 64,
  className,
}: AvatarUploadProps) {
  const { t } = useTranslation();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hasPhoto) {
      setObjectUrl(null);
      return;
    }
    let cancelled = false;
    let createdUrl: string | null = null;
    setLoadingPhoto(true);
    fetchPhoto()
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setObjectUrl(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPhoto(false);
      });
    return () => {
      cancelled = true;
      // Revokes the URL this effect run created, whether on unmount or because hasPhoto/
      // photoVersion changed and a newer fetch is about to replace it - never left dangling.
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchPhoto is a fresh closure each render; re-running on it would refetch every render.
  }, [hasPhoto, photoVersion]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the exact same file later and still get a change event
    if (!file) return;

    const validationKey = validatePhotoFile(file);
    if (validationKey) {
      setError(t(validationKey));
      return;
    }

    setError(null);
    setBusy('upload');
    try {
      await onUpload(file);
    } catch (err) {
      setError(backendErrorMessage(err, t('photoUpload.uploadFailed')));
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async () => {
    setError(null);
    setBusy('remove');
    try {
      await onRemove();
    } catch (err) {
      setError(backendErrorMessage(err, t('photoUpload.removeFailed')));
    } finally {
      setBusy(null);
    }
  };

  const isBusy = busy !== null;

  return (
    <div className={cn('relative inline-block shrink-0', className)} style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-primary-soft text-primary-text"
        style={{ fontSize: Math.round(size * 0.32) }}
      >
        {objectUrl ? (
          <img src={objectUrl} alt={alt} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-bold uppercase">
            {initials}
          </span>
        )}
      </div>

      {(loadingPhoto || isBusy) && (
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
          <Loader2 className="h-1/3 w-1/3 animate-spin text-white" aria-hidden="true" />
        </div>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isBusy}
        aria-label={hasPhoto ? t('photoUpload.changePhoto') : t('photoUpload.addPhoto')}
        title={hasPhoto ? t('photoUpload.changePhoto') : t('photoUpload.addPhoto')}
        className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-primary text-on-primary shadow-sm hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {hasPhoto && (
        <button
          type="button"
          onClick={handleRemove}
          disabled={isBusy}
          aria-label={t('photoUpload.removePhoto')}
          title={t('photoUpload.removePhoto')}
          className="absolute -top-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-red-600 text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_PHOTO_TYPES.join(',')}
        className="sr-only"
        aria-label={hasPhoto ? t('photoUpload.changePhoto') : t('photoUpload.addPhoto')}
        onChange={handleFileChange}
      />

      {error && (
        <p role="alert" className="absolute left-1/2 top-full z-10 mt-1 w-max max-w-[12rem] -translate-x-1/2 text-center text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
