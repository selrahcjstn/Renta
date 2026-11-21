/** Build-time settings from frontend/.env (see .env.example). */
export const config = {
  apiUrl: import.meta.env.VITE_API_URL,
  /** MapTiler browser key. Without it the app uses the built-in illustrated map. */
  mapTilerKey: import.meta.env.VITE_MAPTILER_KEY?.trim() || null,
};
