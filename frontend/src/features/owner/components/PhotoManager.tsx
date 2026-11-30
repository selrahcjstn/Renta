import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { cx } from '../../../shared/lib/cx';
import { mediaUrl } from '../../../shared/lib/media';
import { addListingImage, removeListingImage, reorderListingImages, type Listing } from '../api/items-api';
import { MAX_PHOTOS } from '../listing-form';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Photos of a saved listing: add several at once, move left or right (the first is the cover),
 * remove. Real photos only (design.md section 9): without any, cards show a neutral placeholder.
 */
export function PhotoManager({ listing, onChange }: { listing: Listing; onChange: (listing: Listing) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const photos = listing.images;
  const room = MAX_PHOTOS - photos.length;

  async function upload(files: File[]) {
    setError(null);
    const bad = files.find((f) => !ACCEPT.includes(f.type) || f.size > MAX_BYTES);
    if (bad) return setError(`"${bad.name}" isn't a JPEG, PNG or WebP photo under 5 MB.`);
    if (files.length > room) return setError(`You can add ${room} more photo${room === 1 ? '' : 's'}.`);
    setBusy('upload');
    try {
      let latest = listing;
      for (const file of files) latest = await addListingImage(listing.id, file);
      onChange(latest);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(null);
    }
  }

  async function run(key: string, action: () => Promise<Listing>) {
    setBusy(key);
    setError(null);
    try {
      onChange(await action());
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(null);
    }
  }

  const move = (index: number, by: -1 | 1) => {
    const ids = photos.map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + by, 0, moved!);
    void run(`move-${moved}`, () => reorderListingImages(listing.id, ids));
  };

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Photos">
        {photos.map((photo, index) => (
          <li key={photo.id} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-canvas">
            <img src={mediaUrl(photo.thumbnailUrl) ?? ''} alt={`Photo ${index + 1} of ${listing.name}`} className="size-full object-cover" />
            {index === 0 && (
              <span className="glass-panel absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-bold text-ink">
                <Star className="size-3 fill-accent text-accent" aria-hidden /> Cover
              </span>
            )}
            <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <span className="flex gap-1">
                <PhotoButton label={`Move photo ${index + 1} earlier`} disabled={index === 0 || !!busy} onClick={() => move(index, -1)} icon={<ArrowLeft className="size-4" />} />
                <PhotoButton label={`Move photo ${index + 1} later`} disabled={index === photos.length - 1 || !!busy} onClick={() => move(index, 1)} icon={<ArrowRight className="size-4" />} />
              </span>
              <PhotoButton
                label={`Remove photo ${index + 1}`}
                danger
                disabled={!!busy}
                onClick={() => void run(`remove-${photo.id}`, () => removeListingImage(listing.id, photo.id))}
                icon={busy === `remove-${photo.id}` ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              />
            </div>
          </li>
        ))}
        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={!!busy}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface text-ink-soft transition-colors hover:border-primary/40 hover:text-primary-dark disabled:opacity-60"
            >
              {busy === 'upload' ? <Loader2 className="size-6 animate-spin text-primary" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
              <span className="text-caption font-semibold">{busy === 'upload' ? 'Uploading…' : 'Add photos'}</span>
              <span className="text-micro text-ink-muted">{room} of {MAX_PHOTOS} left</span>
            </button>
          </li>
        )}
      </ul>
      {error && <p role="alert" className="mt-2 text-caption font-medium text-danger-ink">{error}</p>}
      <p className="mt-2 text-caption text-ink-soft">Use your own photos of the actual item. The first photo is the cover.</p>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) void upload(files);
        }}
      />
    </div>
  );
}

function PhotoButton({ label, icon, onClick, disabled, danger }: { label: string; icon: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cx('glass-panel grid size-8 place-items-center rounded-full disabled:opacity-40', danger ? 'text-danger-ink' : 'text-ink')}
    >
      {icon}
    </button>
  );
}
