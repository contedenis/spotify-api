// @packages
import Axios from 'axios';

// @own
import {
  exchangeCode,
  getValidAccessToken,
} from '../auth';
import {
  clearTokens,
  isAccessTokenExpired,
  saveTokens,
} from '../tokenStorage';

jest.mock('axios', () => {
  const post = jest.fn();
  return { create: () => ({ post }), post };
});

const { post } = Axios;

function tokenResponse(data) {
  return Promise.resolve({ data });
}

beforeEach(() => {
  localStorage.clear();
  post.mockReset();
});

describe('tokenStorage', () => {
  it('saves tokens with an expiry and keeps the refresh token when none comes back', () => {
    saveTokens({ access_token: 'a1', expires_in: 3600, refresh_token: 'r1' });
    saveTokens({ access_token: 'a2', expires_in: 3600 });

    expect(localStorage.getItem('token')).toBe('a2');
    expect(localStorage.getItem('refresh_token')).toBe('r1');
    expect(isAccessTokenExpired()).toBe(false);
  });

  it('treats a token about to expire, or without expiry, as expired', () => {
    saveTokens({ access_token: 'a', expires_in: 30 });
    expect(isAccessTokenExpired()).toBe(true);

    clearTokens();
    localStorage.setItem('token', 'legacy-implicit-token');
    expect(isAccessTokenExpired()).toBe(true);
  });
});

describe('exchangeCode', () => {
  it('posts the code and verifier as a form to the token endpoint', async () => {
    post.mockReturnValueOnce(tokenResponse({ access_token: 'a' }));

    await expect(exchangeCode({ code: 'c', codeVerifier: 'v' }))
      .resolves.toEqual({ access_token: 'a' });

    const [url, body, config] = post.mock.calls[0];
    const params = new URLSearchParams(body);
    expect(url).toBe('/api/token');
    expect(config.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(params.get('grant_type')).toBe('authorization_code');
    expect(params.get('code')).toBe('c');
    expect(params.get('code_verifier')).toBe('v');
    expect(params.get('redirect_uri')).toBe('http://127.0.0.1:3000');
    expect(params.get('client_id')).toBeTruthy();
  });

  it('turns a Spotify error into a login error message', async () => {
    post.mockReturnValueOnce(Promise.reject({
      response: { status: 400, data: { error: 'invalid_grant', error_description: 'Invalid authorization code' } },
    }));

    await expect(exchangeCode({ code: 'c', codeVerifier: 'v' }))
      .rejects.toEqual({ message: 'Invalid authorization code', serverError: false });
  });
});

describe('getValidAccessToken', () => {
  it('returns the stored token while it is valid, without network', async () => {
    saveTokens({ access_token: 'a', expires_in: 3600, refresh_token: 'r' });

    await expect(getValidAccessToken()).resolves.toBe('a');
    expect(post).not.toHaveBeenCalled();
  });

  it('refreshes an expired token once for concurrent callers', async () => {
    saveTokens({ access_token: 'old', expires_in: 0, refresh_token: 'r' });
    post.mockReturnValueOnce(tokenResponse({ access_token: 'new', expires_in: 3600 }));

    const tokens = await Promise.all([getValidAccessToken(), getValidAccessToken()]);

    expect(tokens).toEqual(['new', 'new']);
    expect(post).toHaveBeenCalledTimes(1);
    const params = new URLSearchParams(post.mock.calls[0][1]);
    expect(params.get('grant_type')).toBe('refresh_token');
    expect(params.get('refresh_token')).toBe('r');
    expect(localStorage.getItem('token')).toBe('new');
    expect(localStorage.getItem('refresh_token')).toBe('r');
  });

  it('reports an expired session when there is no refresh token', async () => {
    localStorage.setItem('token', 'legacy-implicit-token');

    await expect(getValidAccessToken()).rejects.toMatchObject({ sessionExpired: true });
  });

  it('reports an expired session when Spotify rejects the refresh token', async () => {
    saveTokens({ access_token: 'old', expires_in: 0, refresh_token: 'revoked' });
    post.mockReturnValueOnce(Promise.reject({ response: { status: 400 } }));

    await expect(getValidAccessToken()).rejects.toMatchObject({ sessionExpired: true });
  });

  it('passes on network errors without ending the session', async () => {
    saveTokens({ access_token: 'old', expires_in: 0, refresh_token: 'r' });
    const offline = new Error('Network Error');
    post.mockReturnValueOnce(Promise.reject(offline));

    await expect(getValidAccessToken()).rejects.toBe(offline);
  });
});
