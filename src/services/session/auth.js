// @packages
import Axios from 'axios';

// @own
import {
  ACCOUNTS_URL,
  AUTHENTICATION_ERROR,
  CLIENT_ID,
  REDIRECT_URI,
  SCOPE,
} from './constants';
import {
  getAccessToken,
  getRefreshToken,
  isAccessTokenExpired,
  saveTokens,
} from './tokenStorage';

const accountsApi = Axios.create({
  baseURL: ACCOUNTS_URL,
  timeout: 30000,
});

export function sessionExpiredError() {
  const error = new Error('The session has expired');
  error.sessionExpired = true;
  return error;
}

export function buildAuthorizeUrl({ codeChallenge, state }) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    state,
  });
  return `${ACCOUNTS_URL}/authorize?${params.toString()}`;
}

function requestToken(params) {
  const body = new URLSearchParams({ client_id: CLIENT_ID, ...params });
  return accountsApi
    .post('/api/token', body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    .then(({ data }) => data);
}

export function exchangeCode({ code, codeVerifier }) {
  return requestToken({
    code,
    code_verifier: codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
  }).catch((error) => {
    // eslint-disable-next-line no-throw-literal
    throw {
      message: error.response?.data?.error_description || AUTHENTICATION_ERROR,
      serverError: false,
    };
  });
}

export function refreshAccessToken(refreshToken) {
  return requestToken({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
}

let pendingRefresh = null;

// Resolves with a usable access token, refreshing it first when it is about
// to expire. Concurrent callers share one refresh request.
export function getValidAccessToken() {
  const accessToken = getAccessToken();
  if (accessToken && !isAccessTokenExpired()) {
    return Promise.resolve(accessToken);
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return Promise.reject(sessionExpiredError());
  }

  if (!pendingRefresh) {
    pendingRefresh = refreshAccessToken(refreshToken)
      .then((tokens) => {
        saveTokens(tokens);
        return tokens.access_token;
      })
      .catch((error) => {
        // 4xx means Spotify rejected the refresh token (revoked or expired):
        // the user has to log in again. Anything else (offline, 5xx) is passed on.
        const status = error.response?.status;
        if (status >= 400 && status < 500) {
          throw sessionExpiredError();
        }
        throw error;
      })
      .finally(() => {
        pendingRefresh = null;
      });
  }
  return pendingRefresh;
}
