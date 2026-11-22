import { useEffect, useRef } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { EmptyState, ErrorState } from '../../../shared/ui/States';
import { useStartConversation, type ConversationTarget } from '../api/messages-api';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Which thread the link asks for: `?item=`, `?shop=` or `?request=`. */
function targetFrom(params: URLSearchParams): ConversationTarget | null {
  const item = params.get('item');
  const shop = params.get('shop');
  const request = params.get('request');
  if (item && UUID.test(item)) return { itemId: item };
  if (shop && UUID.test(shop)) return { shopId: shop };
  if (request && UUID.test(request)) return { rentalRequestId: request };
  return null;
}

/**
 * Opens the thread for a shop, item or request and moves on to it. It is a page of its own so a
 * signed-out renter can tap "Message", sign in, and land straight in the conversation (MSG-01).
 */
export function StartConversationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const start = useStartConversation();
  const target = targetFrom(params);
  const started = useRef(false);
  const open = (to: ConversationTarget) =>
    start.mutate(to, { onSuccess: (conversation) => void navigate(paths.conversation(conversation.id), { replace: true }) });

  useEffect(() => {
    if (!target || started.current) return;
    started.current = true;
    open(target);
  });

  if (!target) return <Navigate to={paths.messages} replace />;
  if (start.isError) {
    const { status, message } = parseApiError(start.error);
    if (status === 404) return <NotFoundPage />;
    if (status === 403) {
      return (
        <div className="page max-w-2xl pt-5 md:pt-8">
          <EmptyState headingLevel={1} pose="thinking" title={message} action={<ButtonLink to={paths.messages} variant="secondary">Go to messages</ButtonLink>} />
        </div>
      );
    }
    return <ErrorState description={message} onRetry={() => open(target)} />;
  }
  return <PageLoader />;
}
