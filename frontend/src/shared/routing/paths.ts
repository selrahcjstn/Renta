/**
 * Every URL in the app, in one place. Pages link with these helpers instead of typing paths,
 * so a route can move without hunting through components. The route table is in app/router.tsx.
 *
 *   /                 marketing landing page (public)
 *   /welcome          onboarding
 *   /signin /signup   authentication (and /forgot-password, /reset-password)
 *   /app/...          the marketplace app
 *   /admin/...        the admin dashboard
 */
const APP = '/app';

export const paths = {
  landing: '/',
  welcome: '/welcome',
  signIn: '/signin',
  signUp: '/signup',
  forgotPassword: '/forgot-password',
  /** Opened from the reset email, with the token in the fragment: /reset-password#token=… */
  resetPassword: '/reset-password',

  home: APP,
  explore: `${APP}/explore`,
  search: `${APP}/search`,
  shop: (id: string) => `${APP}/shops/${encodeURIComponent(id)}`,
  item: (id: string) => `${APP}/items/${encodeURIComponent(id)}`,
  requestItem: (id: string) => `${APP}/items/${encodeURIComponent(id)}/request`,
  messages: `${APP}/messages`,
  conversation: (id: string) => `${APP}/messages/${encodeURIComponent(id)}`,
  /** Opens (or creates) the thread for a shop, item or request, after sign-in if needed. */
  startConversation: (target: { shop: string } | { item: string } | { request: string }) =>
    `${APP}/messages/new?${new URLSearchParams(target as Record<string, string>).toString()}`,
  rentals: `${APP}/rentals`,
  notifications: `${APP}/notifications`,
  rental: (id: string) => `${APP}/rentals/${encodeURIComponent(id)}`,
  profile: `${APP}/profile`,

  /** Owner area (sign-in required). */
  owner: `${APP}/owner`,
  openShop: `${APP}/owner/setup`,
  editShop: `${APP}/owner/shop`,
  newListing: `${APP}/owner/items/new`,
  editListing: (id: string) => `${APP}/owner/items/${encodeURIComponent(id)}`,

  /** Admin dashboard (admins only). */
  admin: '/admin',
  adminReports: '/admin/reports',
  adminUsers: '/admin/users',
  adminShops: '/admin/shops',
  adminListings: '/admin/listings',
  adminReviews: '/admin/reviews',
  adminRentals: '/admin/rentals',
  adminAudit: '/admin/audit',
} as const;

/** `paths.search` with query parameters, skipping empty ones. */
export function searchPath(params: { q?: string | null; category?: string | null } = {}): string {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.category) query.set('category', params.category);
  const text = query.toString();
  return text ? `${paths.search}?${text}` : paths.search;
}
