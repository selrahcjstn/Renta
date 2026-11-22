import { CalendarCheck, MessageCircle, Pencil } from 'lucide-react';
import { useParams } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { distanceKm } from '../../../shared/lib/geo';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { ErrorState } from '../../../shared/ui/States';
import { useAuth } from '../../auth/context/useAuth';
import { useCategories } from '../../catalog/api/categories';
import { conversationForShop, getItem, getShop, shopDistance } from '../../catalog/catalog';
import { ShopLogo } from '../../catalog/components/Placeholders';
import { usePublicListing, type Listing } from '../../owner/api/items-api';
import { useMyShop } from '../../owner/api/shop-api';
import { ShopBadge } from '../../owner/components/ShopBadge';
import { ItemDetailView } from '../components/ItemDetailView';
import { ReportButton } from '../../reports/ReportButton';

const PREVIEW: Partial<Record<Listing['status'], string>> = {
  draft: 'Only you can see this draft. Publish it from the editor.',
  archived: 'This item is archived and hidden from renters.',
  hidden: 'A moderator hid this item from renters.',
};

/**
 * An item page. Real listings come from the API; the sample items
 * keep working for links from the sample pages (messages, rentals, the landing demo).
 */
export function ItemPage() {
  const { id = '' } = useParams();
  return getItem(id) ? <SampleItem id={id} /> : <LiveItem id={id} />;
}

function LiveItem({ id }: { id: string }) {
  const { location } = useLocationContext();
  const auth = useAuth();
  const listing = usePublicListing(id);
  const myShop = useMyShop(auth.status === 'authenticated');
  if (listing.isPending) return <PageLoader />;
  if (listing.isError) return <ErrorState onRetry={() => void listing.refetch()} />;
  if (!listing.data?.shop) return <NotFoundPage />;
  const item = listing.data;
  const shop = item.shop!;
  const isOwner = auth.status === 'authenticated' && myShop.data?.id === item.shopId;
  const available = item.status === 'active';

  return (
    <ItemDetailView
      item={{
        id: item.id,
        name: item.name,
        categoryName: item.category.name,
        categorySlug: item.category.slug,
        description: item.description,
        rate: item.rentalRate,
        rateUnit: item.rateUnit,
        deposit: item.depositAmount,
        depositTerms: item.depositTerms,
        conditions: item.conditions,
        available,
        photos: item.images.map((i) => i.url),
        blocked: item.blockedPeriods,
        shop: {
          id: shop.id,
          name: shop.name,
          area: shop.area,
          distanceKm: shop.latitude !== null && shop.longitude !== null ? distanceKm(location, { lat: shop.latitude, lng: shop.longitude }) : null,
          rating: shop.rating ?? null,
          logo: <ShopBadge name={shop.name} logoUrl={shop.logoUrl} className="size-12 rounded-md text-body-lg" />,
        },
        ownerPreview: isOwner ? (PREVIEW[item.status] ?? 'This is how renters see your item.') : null,
      }}
      report={isOwner ? undefined : <ReportButton targetType="item" targetId={item.id} label="Report this listing" />}
      actions={
        isOwner ? (
          <ButtonLink to={paths.editListing(item.id)} className="min-w-0 flex-1 px-3" icon={<Pencil className="size-5" aria-hidden />}>
            Edit this item
          </ButtonLink>
        ) : (
          <>
            <ButtonLink
              to={paths.startConversation({ item: item.id })}
              variant="secondary"
              className="min-w-0 flex-1 px-3 max-md:text-body"
              icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
            >
              Message owner
            </ButtonLink>
            {available ? (
              <ButtonLink to={paths.requestItem(item.id)} className="min-w-0 flex-[1.2] px-3 max-md:text-body" icon={<CalendarCheck className="size-5" aria-hidden />}>
                Request to rent
              </ButtonLink>
            ) : (
              <Button disabled className="min-w-0 flex-[1.2] px-3 max-md:text-body" icon={<CalendarCheck className="size-5" aria-hidden />}>
                Not available
              </Button>
            )}
          </>
        )
      }
    />
  );
}

function SampleItem({ id }: { id: string }) {
  const { location } = useLocationContext();
  const categories = useCategories();
  const item = getItem(id)!;
  const shop = getShop(item.shopId);
  if (!shop) return <NotFoundPage />;
  const available = item.status === 'active';
  const conversation = conversationForShop(shop.id);

  return (
    <ItemDetailView
      item={{
        id: item.id,
        name: item.name,
        categoryName: categories.data?.find((c) => c.slug === item.categorySlug)?.name ?? null,
        categorySlug: item.categorySlug,
        description: item.description,
        rate: item.rate,
        rateUnit: item.rateUnit,
        deposit: item.deposit,
        depositTerms: null,
        conditions: item.conditions,
        available,
        photos: [],
        blocked: [],
        shop: {
          id: shop.id,
          name: shop.name,
          area: shop.area,
          distanceKm: shopDistance(shop, location),
          rating: shop.rating,
          logo: <ShopLogo shop={shop} className="size-12 rounded-md text-body-lg" />,
        },
        ownerPreview: null,
      }}
      actions={
        <>
          <ButtonLink
            to={conversation ? paths.conversation(conversation.id) : paths.messages}
            variant="secondary"
            className="min-w-0 flex-1 px-3 max-md:text-body"
            icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
          >
            Message owner
          </ButtonLink>
          {available ? (
            <ButtonLink to={paths.requestItem(item.id)} className="min-w-0 flex-[1.2] px-3 max-md:text-body" icon={<CalendarCheck className="size-5" aria-hidden />}>
              Rent request
            </ButtonLink>
          ) : (
            <Button disabled className="min-w-0 flex-[1.2] px-3 max-md:text-body">
              Not available
            </Button>
          )}
        </>
      }
    />
  );
}
