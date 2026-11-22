import { UserAvatar } from '../../../shared/ui/UserAvatar';
import { ShopBadge } from '../../owner/components/ShopBadge';
import type { Conversation } from '../api/messages-api';

/** The other side's picture: the shop's logo for a renter, the renter's photo for an owner. */
export function Counterpart({ conversation, className }: { conversation: Pick<Conversation, 'with'>; className?: string }) {
  const { with: other } = conversation;
  return other.kind === 'shop' ? (
    <ShopBadge name={other.name} logoUrl={other.imageUrl} className={className} />
  ) : (
    <UserAvatar name={other.name} src={other.imageUrl} className={className} />
  );
}
