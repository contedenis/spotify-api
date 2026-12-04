// @packages
import React from 'react';
import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import configureStore from 'redux-mock-store';

// @app
import { AuthContext } from 'components/Context/Auth';
import { SPOTIFY_STATE } from 'services/session/constants';
import {
  endLoginProcess,
  initLoginProcess,
  initLogoutProcess,
} from 'services/session/actions';

// @own
import Login from '../index';

function renderLogin({ authStatus = false } = {}) {
  const store = configureStore([])({});
  const auth = { authStatus, onLogin: jest.fn(), onLogout: jest.fn() };
  render(
    <Provider store={store}>
      <AuthContext.Provider value={auth}>
        <Login />
      </AuthContext.Provider>
    </Provider>,
  );
  return { auth, store };
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Login', () => {
  it('starts the Spotify login when logged out', () => {
    const { store } = renderLogin();

    userEvent.click(screen.getByRole('button', { name: /login to spotify/i }));

    expect(store.getActions()).toEqual([
      initLoginProcess({ state: expect.any(String), stateKey: SPOTIFY_STATE }),
    ]);
  });

  it('logs out when logged in', () => {
    const { auth, store } = renderLogin({ authStatus: true });

    userEvent.click(screen.getByRole('button', { name: /log out/i }));

    expect(store.getActions()).toEqual([
      initLogoutProcess({ key: 'token', onLogout: auth.onLogout }),
    ]);
  });

  it('finishes the login when Spotify redirects back with a code', () => {
    window.history.replaceState(null, '', '/?code=abc&state=xyz');

    const { auth, store } = renderLogin();

    expect(store.getActions()).toEqual([
      endLoginProcess({ search: '?code=abc&state=xyz', stateKey: SPOTIFY_STATE, onLogin: auth.onLogin }),
    ]);
  });

  it('finishes the login when Spotify redirects back with an error', () => {
    window.history.replaceState(null, '', '/?error=access_denied&state=xyz');

    const { store } = renderLogin();

    expect(store.getActions()).toEqual([
      endLoginProcess({
        search: '?error=access_denied&state=xyz',
        stateKey: SPOTIFY_STATE,
        onLogin: expect.any(Function),
      }),
    ]);
  });

  it('does nothing on a normal visit', () => {
    const { store } = renderLogin();

    expect(store.getActions()).toEqual([]);
  });
});
