import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { PageLoader } from '../shared/ui/PageLoader';
import { GuestOnly } from '../features/auth/routes/GuestOnly';
import { RequireAuth } from '../features/auth/routes/RequireAuth';
import { NotFoundPage } from '../shared/pages/NotFoundPage';
import { AppLayout } from './layout/AppLayout';

/**
 * The route table. Groups:
 *   - marketing: the public landing page and onboarding (no app chrome)
 *   - auth: sign in / sign up / forgot password, only for signed-out visitors (GuestOnly); the
 *     reset page from the email works either way
 *   - app (/app/...): the marketplace inside AppLayout. Browsing is public; requests, messages,
 *     rentals, the profile and the owner area need a signed-in user (RequireAuth).
 *   - admin (/admin/...): the admin dashboard in its own layout, for admins only.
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

const auth: RouteObject = {
  element: <GuestOnly />,
  children: [
    { path: 'signin', lazy: page(() => import('../features/auth/pages/SignInPage'), 'SignInPage') },
    { path: 'signup', lazy: page(() => import('../features/auth/pages/SignUpPage'), 'SignUpPage') },
    { path: 'forgot-password', lazy: page(() => import('../features/auth/pages/ForgotPasswordPage'), 'ForgotPasswordPage') },
  ],
};

/** Opened from an email, so it works whether or not someone is signed in on this browser. */
const resetPassword: RouteObject = { path: 'reset-password', lazy: page(() => import('../features/auth/pages/ResetPasswordPage'), 'ResetPasswordPage') };

const app: RouteObject = {
  path: 'app',
  element: <AppLayout />,
  children: [
    { index: true, lazy: page(() => import('../features/home/pages/HomePage'), 'HomePage') },
    { path: 'explore', lazy: page(() => import('../features/explore/pages/ExplorePage'), 'ExplorePage') },
    { path: 'search', lazy: page(() => import('../features/search/pages/SearchPage'), 'SearchPage') },
    { path: 'shops/:id', lazy: page(() => import('../features/shops/pages/ShopPage'), 'ShopPage') },
    { path: 'items/:id', lazy: page(() => import('../features/items/pages/ItemPage'), 'ItemPage') },
    {
      element: <RequireAuth />,
      children: [
        { path: 'items/:id/request', lazy: page(() => import('../features/rentals/pages/RentalRequestPage'), 'RentalRequestPage') },
        { path: 'messages', lazy: page(() => import('../features/messages/pages/MessagesPage'), 'MessagesPage') },
        { path: 'messages/new', lazy: page(() => import('../features/messages/pages/StartConversationPage'), 'StartConversationPage') },
        { path: 'messages/:id', lazy: page(() => import('../features/messages/pages/ConversationPage'), 'ConversationPage') },
        { path: 'notifications', lazy: page(() => import('../features/notifications/pages/NotificationsPage'), 'NotificationsPage') },
        { path: 'rentals', lazy: page(() => import('../features/rentals/pages/RentalsPage'), 'RentalsPage') },
        { path: 'rentals/:id', lazy: page(() => import('../features/rentals/pages/RentalDetailPage'), 'RentalDetailPage') },
        { path: 'profile', lazy: page(() => import('../features/profile/pages/ProfilePage'), 'ProfilePage') },
        { path: 'owner', lazy: page(() => import('../features/owner/pages/OwnerDashboardPage'), 'OwnerDashboardPage') },
        { path: 'owner/setup', lazy: page(() => import('../features/owner/pages/OpenShopPage'), 'OpenShopPage') },
        { path: 'owner/shop', lazy: page(() => import('../features/owner/pages/EditShopPage'), 'EditShopPage') },
        { path: 'owner/items/new', lazy: page(() => import('../features/owner/pages/ListingEditorPage'), 'ListingEditorPage') },
        { path: 'owner/items/:id', lazy: page(() => import('../features/owner/pages/ListingEditorPage'), 'ListingEditorPage') },
      ],
    },
    { path: '*', element: <NotFoundPage /> },
  ],
};

const admin: RouteObject = {
  path: 'admin',
  element: <RequireAuth />,
  children: [
    {
      lazy: page(() => import('../features/admin/layout/AdminLayout'), 'AdminLayout'),
      children: [
        { index: true, lazy: page(() => import('../features/admin/pages/AdminOverviewPage'), 'AdminOverviewPage') },
        { path: 'reports', lazy: page(() => import('../features/admin/pages/AdminReportsPage'), 'AdminReportsPage') },
        { path: 'users', lazy: page(() => import('../features/admin/pages/AdminDirectoryPages'), 'AdminUsersPage') },
        { path: 'shops', lazy: page(() => import('../features/admin/pages/AdminDirectoryPages'), 'AdminShopsPage') },
        { path: 'listings', lazy: page(() => import('../features/admin/pages/AdminDirectoryPages'), 'AdminListingsPage') },
        { path: 'reviews', lazy: page(() => import('../features/admin/pages/AdminDirectoryPages'), 'AdminReviewsPage') },
        { path: 'rentals', lazy: page(() => import('../features/admin/pages/AdminDirectoryPages'), 'AdminRentalsPage') },
        { path: 'audit', lazy: page(() => import('../features/admin/pages/AdminAuditPage'), 'AdminAuditPage') },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
};

export const routes: RouteObject[] = [
  {
    path: '/',
    HydrateFallback: PageLoader,
    children: [...marketing, auth, resetPassword, app, admin, { path: '*', element: <NotFoundPage /> }],
  },
];
