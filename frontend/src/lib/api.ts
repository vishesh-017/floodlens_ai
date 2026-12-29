export const API_BASE: string =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('amplifyapp.com')
    ? 'https://54.90.191.135.sslip.io'
    : '');

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
