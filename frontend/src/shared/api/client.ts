import axios from 'axios';
import { config } from '../config';

/** The one HTTP client. The base URL comes from VITE_API_URL (frontend/.env.example). */
export const api = axios.create({
  baseURL: config.apiUrl,
  timeout: 10_000,
});
