import axios from 'axios';

/** The one HTTP client. The base URL comes from VITE_API_URL (frontend/.env.example). */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10_000,
});
