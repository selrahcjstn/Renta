import { useParams } from 'react-router';
import { useAuth } from '../../auth/context/useAuth';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { distanceKm } from '../../../shared/lib/geo';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { EmptyState, ErrorState } from '../../../shared/ui/States';
import { conversationForShop, getShop, itemsOfShop, shopDistance } from '../../catalog/catalog';
import { ItemCard } from '../../catalog/components/ItemCard';
import { HueCover, ShopCover, ShopLogo, hueFrom } from '../../catalog/components/Placeholders';
import { useMyShop, usePublicShop, type MyShop } from '../../owner/api/shop-api';
import { ShopBadge } from '../../owner/components/ShopBadge';
import { ShopItems } from '../components/ShopItems';
import { ShopProfileView } from '../components/ShopProfileView';
import { ReportButton } from '../../reports/ReportButton';
import { ShopReviews } from '../../reviews/components/ShopReviews';

/**
 * A shop page. Real shops come from the API; the sample shops keep
 * working for links from the sample pages (messages, rentals, the landing demo).
 */
export function ShopPage() {
  const { id = '' } = useParams();
  const sample = getShop(id);
  return sample ? <SampleShop id={id} /> : <LiveShop id={id} />;
}

function LiveShop({ id }: { id: string }) {
  const { location } = useLocationContext();
  const auth = useAuth();
  const shop = usePublicShop(id);
  const myShop = useMyShop(auth.status === 'authenticated');
  if (shop.isPending) return <PageLoader />;
  if (shop.isError) return <ErrorState onRetry={() => void shop.refetch()} />;
  if (!shop.data) return <NotFoundPage />;
  const data: MyShop = shop.data;
  const where = data.location;

  return (
    <ShopItems shopId={data.id} shopName={data.name}>
      {({ count, list }) => (
        <ShopProfileView
          shop={{
            name: data.name,
            providerType: data.providerType,
            tagline: null,
            area: where?.area ?? 'Location not set',
            distanceKm: where ? distanceKm(location, { lat: where.latitude, lng: where.longitude }) : null,
            rating: data.rating ?? null,
            about: data.description,
            hours: data.operatingHours,
            contactEmail: data.contactEmail,
            contactPhone: data.contactPhone,
            joined: data.createdAt,
            paused: data.status === 'paused',
          }}
          cover={<HueCover hue={hueFrom(data.id)} className="h-44 md:h-56 md:rounded-2xl" />}
          logo={<ShopBadge name={data.name} logoUrl={data.logoUrl} className="size-20 rounded-xl text-h3 ring-4 ring-canvas" />}
          itemCount={count}
          items={list}
          messageTo={myShop.data?.id === data.id ? undefined : paths.startConversation({ shop: data.id })}
          reviews={<ShopReviews shopId={data.id} />}
          report={myShop.data?.id === data.id ? undefined : <ReportButton targetType="provider" targetId={data.id} label="Report this shop" />}
        />
      )}
    </ShopItems>
  );
}

function SampleShop({ id }: { id: string }) {
  const { location } = useLocationContext();
  const shop = getShop(id)!;
  const items = itemsOfShop(shop.id);
  const conversation = conversationForShop(shop.id);
  return (
    <ShopProfileView
      shop={{
        name: shop.name,
        providerType: shop.providerType,
        tagline: shop.tagline,
        area: shop.area,
        distanceKm: shopDistance(shop, location),
        rating: shop.rating,
        about: shop.about,
        hours: shop.hours,
        contactEmail: null,
        contactPhone: null,
        joined: shop.joined,
        paused: false,
      }}
      cover={<ShopCover shop={shop} className="h-44 md:h-56 md:rounded-2xl" />}
      logo={<ShopLogo shop={shop} className="size-20 rounded-xl text-h3 ring-4 ring-canvas" />}
      itemCount={items.length}
      messageTo={conversation ? paths.conversation(conversation.id) : paths.messages}
      items={
        items.length === 0 ? (
          <EmptyState title="No items listed yet." description="Check back soon or message the shop." />
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} shop={shop} />
            ))}
          </div>
        )
      }
    />
  );
}
