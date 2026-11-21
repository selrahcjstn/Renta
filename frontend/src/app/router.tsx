import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { PageLoader } from '../shared/ui/PageLoader';
import { NotFoundPage } from '../shared/pages/NotFoundPage';
import { AppLayout } from './layout/AppLayout';

/**
 * The route table. Two groups:
 *   - marketing: the public landing page and onboarding (no app chrome)
 *   - app (/app/...): the marketplace inside AppLayout (header + bottom navigation)
 *
 * Every page is lazy-loaded, so each one ships as its own chunk and the landing page stays light.
 * URLs live in shared/routing/paths.ts; keep both files in step.
 */
type PageModule = Record<string, ComponentType>;

const page = (load: () => Promise<PageModule>, name: string) => async () => {
  const module = await load();
  return { Component: module[name] };
};

const marketing: RouteObject[] = [
  { index: true, lazy: page(() => import('../features/landing/pages/LandingPage'), 'LandingPage') },
  { path: 'welcome', lazy: page(() => import('../features/onboarding/pages/WelcomePage'), 'WelcomePage') },
];

const app: RouteObject = {
  path: 'app',
  element: <AppLayout />,
  children: [
    { index: true, lazy: page(() => import('../features/home/pages/HomePage'), 'HomePage') },
    { path: 'explore', lazy: page(() => import('../features/explore/pages/ExplorePage'), 'ExplorePage') },
    { path: 'search', lazy: page(() => import('../features/search/pages/SearchPage'), 'SearchPage') },
    { path: 'shops/:id', lazy: page(() => import('../features/shops/pages/ShopPage'), 'ShopPage') },
    { path: 'items/:id', lazy: page(() => import('../features/items/pages/ItemPage'), 'ItemPage') },
    { path: 'items/:id/request', lazy: page(() => import('../features/rentals/pages/RentalRequestPage'), 'RentalRequestPage') },
    { path: 'messages', lazy: page(() => import('../features/messages/pages/MessagesPage'), 'MessagesPage') },
    { path: 'messages/:id', lazy: page(() => import('../features/messages/pages/ConversationPage'), 'ConversationPage') },
    { path: 'rentals', lazy: page(() => import('../features/rentals/pages/RentalsPage'), 'RentalsPage') },
    { path: 'rentals/:id', lazy: page(() => import('../features/rentals/pages/RentalDetailPage'), 'RentalDetailPage') },
    { path: 'profile', lazy: page(() => import('../features/profile/pages/ProfilePage'), 'ProfilePage') },
    { path: '*', element: <NotFoundPage /> },
  ],
};

export const routes: RouteObject[] = [
  {
    path: '/',
    HydrateFallback: PageLoader,
    children: [...marketing, app, { path: '*', element: <NotFoundPage /> }],
  },
];
