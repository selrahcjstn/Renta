import type { RouteObject } from 'react-router';
import { ExplorePage } from '../features/explore/pages/ExplorePage';
import { HomePage } from '../features/home/pages/HomePage';
import { ItemPage } from '../features/items/pages/ItemPage';
import { ConversationPage } from '../features/messages/pages/ConversationPage';
import { MessagesPage } from '../features/messages/pages/MessagesPage';
import { WelcomePage } from '../features/onboarding/pages/WelcomePage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { RentalDetailPage } from '../features/rentals/pages/RentalDetailPage';
import { RentalRequestPage } from '../features/rentals/pages/RentalRequestPage';
import { RentalsPage } from '../features/rentals/pages/RentalsPage';
import { SearchPage } from '../features/search/pages/SearchPage';
import { ShopPage } from '../features/shops/pages/ShopPage';
import { NotFoundPage } from '../shared/pages/NotFoundPage';
import { AppLayout } from './layout/AppLayout';

/** Kept as plain route objects so tests can mount them in a memory router. */
export const routes: RouteObject[] = [
  { path: '/welcome', element: <WelcomePage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/explore', element: <ExplorePage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/shops/:id', element: <ShopPage /> },
      { path: '/items/:id', element: <ItemPage /> },
      { path: '/items/:id/request', element: <RentalRequestPage /> },
      { path: '/messages', element: <MessagesPage /> },
      { path: '/messages/:id', element: <ConversationPage /> },
      { path: '/rentals', element: <RentalsPage /> },
      { path: '/rentals/:id', element: <RentalDetailPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
