import type { ApiErrorResponse, ProfileResponse } from './types';

const apiBaseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function postProfile(
  endpoint: string,
  url: string,
): Promise<ProfileResponse> {
  const response = await fetch(`${apiBaseUrl}/api/v1/profiles${endpoint}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const body = await response.json() as ProfileResponse | ApiErrorResponse;

  if (!response.ok || !body.success) {
    throw body.success
      ? new Error('Unexpected API response')
      : new Error(body.error.message);
  }

  return body;
}

export function lookupProfile(url: string): Promise<ProfileResponse> {
  return postProfile('', url);
}

export function refreshProfile(url: string): Promise<ProfileResponse> {
  return postProfile('/refresh', url);
}
