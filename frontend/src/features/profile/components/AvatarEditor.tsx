import { Camera, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import type { SessionUser } from '../../../shared/api/types';
import { useToast } from '../../../shared/ui/Toast';
import { UserAvatar } from '../../../shared/ui/UserAvatar';
import { removeAvatar, uploadAvatar } from '../api/profile-api';

const ACCEPT = 'image/jpeg,image/png,image/webp';
const MAX_BYTES = 5 * 1024 * 1024;

/** The profile photo with a clay camera button to change it and a small remove action. */
export function AvatarEditor({ user, onChange }: { user: SessionUser; onChange: (user: SessionUser) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<SessionUser>, done: string) {
    setBusy(true);
    setError(null);
    try {
      onChange(await action());
      toast.show(done);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  function pick(file: File | undefined) {
    if (!file) return;
    if (!ACCEPT.split(',').includes(file.type)) return setError('Choose a JPEG, PNG or WebP photo.');
    if (file.size > MAX_BYTES) return setError('Photos must be 5 MB or smaller.');
    void run(() => uploadAvatar(file), 'Profile photo updated.');
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-24 text-h2 shadow-floating ring-4" />
        {busy && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-white/70">
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
          </span>
        )}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={user.avatarUrl ? 'Change profile photo' : 'Add a profile photo'}
          className="clay-button absolute -bottom-1 -right-1 grid size-10 place-items-center rounded-full ring-4 ring-white"
        >
          <Camera className="size-4.5" aria-hidden />
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      {user.avatarUrl && (
        <button
          type="button"
          onClick={() => void run(removeAvatar, 'Profile photo removed.')}
          disabled={busy}
          className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-caption font-semibold text-ink-soft hover:text-danger-ink"
        >
          <Trash2 className="size-3.5" aria-hidden /> Remove photo
        </button>
      )}
      {error && (
        <p role="alert" className="max-w-56 text-center text-caption font-medium text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
