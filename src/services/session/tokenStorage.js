export const ACCESS_TOKEN_KEY = 'token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const EXPIRES_AT_KEY = 'token_expires_at';

// Refresh a minute early so a request never leaves with a token about to expire.
const EXPIRY_MARGIN_MS = 60 * 1000;

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveTokens({
  access_token: accessToken,
  expires_in: expiresIn,
  refresh_token: refreshToken,
}) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + expiresIn * 1000));
  // Spotify does not always rotate the refresh token: keep the old one if none comes back.
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function isAccessTokenExpired() {
  const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY));
  // A token without an expiry (e.g. left over from the old implicit flow) counts as expired.
  return !expiresAt || Date.now() >= expiresAt - EXPIRY_MARGIN_MS;
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(EXPIRES_AT_KEY);
}
