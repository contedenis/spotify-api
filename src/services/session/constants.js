const REDIRECT_URIS = {
  // Spotify no longer accepts `localhost` as a redirect: only loopback IPs over HTTP.
  development: 'http://127.0.0.1:3000',
  production: 'https://spotify-site-api.netlify.app',
  test: 'http://127.0.0.1:3000',
};

export const ACCOUNTS_URL = 'https://accounts.spotify.com';
export const AUTHENTICATION_ERROR = 'There was an error during the authentication';
export const CLIENT_ID = process.env.REACT_APP_SPOTIFY_CLIENT_ID || 'bfec3249a28a4adf8c0c093e2ea32b10';
export const CODE_VERIFIER_KEY = 'spotify_code_verifier';
export const FAIL = 'FAIL';
export const LOGGED_IN = 'LOGGED_IN';
export const LOGGED_OUT = 'LOGGED_OUT';
export const REDIRECCION_ERROR = 'There was an error during the redirection';
export const REDIRECT_URI = process.env.REACT_APP_SPOTIFY_REDIRECT_URI
  || REDIRECT_URIS[process.env.NODE_ENV];
export const SCOPE = [
  'playlist-read-collaborative',
  'playlist-read-private',
  'streaming',
  'user-modify-playback-state',
  'user-read-email',
  'user-read-playback-state',
  'user-read-private',
  'user-read-recently-played',
  'user-top-read',
].join(' ');
export const SPOTIFY_STATE = 'spotify_auth_state';
