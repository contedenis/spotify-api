// @packages
import { takeLatest } from 'redux-saga/effects';
import { runSaga } from 'redux-saga';

// @app
import { setAuthError } from 'services/authError/actions';

// @own
import {
  endLoginProcessWatcher,
  endLoginProcessWorker,
  getAvailableDevicesWatcher,
  getAvailableDevicesWorker,
  getUserWatcher,
  getUserWorker,
  initLoginProcessWatcher,
  initLoginProcessWorker,
  initLogoutProcessWatcher,
  initLogoutProcessWorker,
  putCurrentDeviceWatcher,
  putCurrentDeviceWorker,
} from '../sagas';
import {
  END_LOGIN_PROCESS,
  GET_AVAILABLE_DEVICES,
  GET_USER,
  INIT_LOGIN_PROCESS,
  INIT_LOGOUT_PROCESS,
  PUT_CURRENT_DEVICE,
} from '../actionTypes';
import {
  getAvailableDevicesFail,
  getAvailableDevicesSuccess,
  getUser,
  getUserFail,
  getUserSuccess,
  loginFail,
  loginSuccess,
  logoutFail,
  logoutSuccess,
  putCurrentDeviceFail,
  putCurrentDeviceSuccess,
} from '../actions';
import {
  AUTHENTICATION_ERROR,
  CODE_VERIFIER_KEY,
  SPOTIFY_STATE,
} from '../constants';
import * as api from '../api';
import * as auth from '../auth';
import { generateCodeChallenge } from '../pkce';

jest.mock('services/session/api', () => ({
  getUser: jest.fn(),
  getAvailableDevices: jest.fn(),
  putCurrentDevice: jest.fn(),
}));

jest.mock('services/session/auth', () => ({
  ...jest.requireActual('services/session/auth'),
  exchangeCode: jest.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

function defaultValues() {
  const dispatched = [];
  const mockStore = {
    getState: () => ({
      availableDevices: [],
      deviceId: null,
      loading: false,
      sessionState: 'LOGGED_OUT',
      user: {},
    }),
    dispatch: (action) => dispatched.push(action),
  };

  return { dispatched, mockStore };
}

describe('sagas', () => {
  it('Should fire on INIT_LOGIN_PROCESS', () => {
    const gen = initLoginProcessWatcher();
    const expected = takeLatest(INIT_LOGIN_PROCESS, initLoginProcessWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  it('Should fire on END_LOGIN_PROCESS', () => {
    const gen = endLoginProcessWatcher();
    const expected = takeLatest(END_LOGIN_PROCESS, endLoginProcessWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  describe('initLoginProcessWorker', () => {
    const { location } = window;

    beforeEach(() => {
      delete window.location;
      window.location = { assign: jest.fn() };
    });

    afterEach(() => {
      window.location = location;
    });

    it('stores state and verifier, then redirects with a S256 challenge', async () => {
      const { dispatched, mockStore } = defaultValues();

      await runSaga(
        mockStore,
        initLoginProcessWorker,
        { payload: { state: 'my-state', stateKey: SPOTIFY_STATE } },
      ).toPromise();

      const verifier = localStorage.getItem(CODE_VERIFIER_KEY);
      const url = new URL(window.location.assign.mock.calls[0][0]);
      const challenge = await generateCodeChallenge(verifier);

      expect(dispatched).toEqual([]);
      expect(localStorage.getItem(SPOTIFY_STATE)).toBe('my-state');
      expect(verifier).toHaveLength(64);
      expect(url.origin + url.pathname).toBe('https://accounts.spotify.com/authorize');
      expect(url.searchParams.get('response_type')).toBe('code');
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      expect(url.searchParams.get('code_challenge')).toBe(challenge);
      expect(url.searchParams.get('state')).toBe('my-state');
      expect(url.searchParams.get('redirect_uri')).toBe('http://127.0.0.1:3000');
    });
  });

  describe('endLoginProcessWorker', () => {
    const tokens = {
      access_token: 'access',
      expires_in: 3600,
      refresh_token: 'refresh',
    };

    function run(search) {
      const { dispatched, mockStore } = defaultValues();
      const onLogin = jest.fn();
      const task = runSaga(
        mockStore,
        endLoginProcessWorker,
        { payload: { search, onLogin, stateKey: SPOTIFY_STATE } },
      );
      return task.toPromise().then(() => ({ dispatched, onLogin }));
    }

    beforeEach(() => {
      localStorage.setItem(SPOTIFY_STATE, 'my-state');
      localStorage.setItem(CODE_VERIFIER_KEY, 'my-verifier');
      window.history.replaceState({}, '', '/?code=the-code&state=my-state');
    });

    it('exchanges the code, stores the tokens and logs in', async () => {
      auth.exchangeCode.mockResolvedValueOnce(tokens);

      const { dispatched, onLogin } = await run('?code=the-code&state=my-state');

      expect(auth.exchangeCode).toHaveBeenCalledWith({
        code: 'the-code',
        codeVerifier: 'my-verifier',
      });
      expect(dispatched).toEqual([
        loginSuccess(),
        getUser({ token: 'access' }),
      ]);
      expect(onLogin).toHaveBeenCalledWith(true);
      expect(localStorage.getItem('token')).toBe('access');
      expect(localStorage.getItem('refresh_token')).toBe('refresh');
      expect(localStorage.getItem(SPOTIFY_STATE)).toBeUndefined();
      expect(localStorage.getItem(CODE_VERIFIER_KEY)).toBeUndefined();
      expect(window.location.search).toBe('');
    });

    it('fails without exchanging when the state does not match', async () => {
      const { dispatched, onLogin } = await run('?code=the-code&state=other-state');

      expect(auth.exchangeCode).not.toHaveBeenCalled();
      expect(onLogin).not.toHaveBeenCalled();
      expect(dispatched).toEqual([
        loginFail({ errorMessage: AUTHENTICATION_ERROR }),
        setAuthError({ status: false }),
      ]);
    });

    it('fails when the user denied access', async () => {
      const { dispatched } = await run('?error=access_denied&state=my-state');

      expect(auth.exchangeCode).not.toHaveBeenCalled();
      expect(dispatched).toEqual([
        loginFail({ errorMessage: AUTHENTICATION_ERROR }),
        setAuthError({ status: false }),
      ]);
    });

    it('fails when Spotify rejects the code', async () => {
      auth.exchangeCode.mockRejectedValueOnce({ message: 'Invalid authorization code', serverError: false });

      const { dispatched, onLogin } = await run('?code=the-code&state=my-state');

      expect(onLogin).not.toHaveBeenCalled();
      expect(localStorage.getItem('token')).toBeUndefined();
      expect(dispatched).toEqual([
        loginFail({ errorMessage: 'Invalid authorization code' }),
        setAuthError({ status: false }),
      ]);
    });
  });

  it('Should fire on INIT_LOGOUT_PROCESS', () => {
    const gen = initLogoutProcessWatcher();
    const expected = takeLatest(INIT_LOGOUT_PROCESS, initLogoutProcessWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  it('initLogoutProcess success', async () => {
    const { dispatched, mockStore } = defaultValues();
    const onLogout = jest.fn();
    localStorage.setItem('token', 'token');
    localStorage.setItem('refresh_token', 'refresh');
    localStorage.setItem('token_expires_at', '123');

    await runSaga(
      mockStore,
      initLogoutProcessWorker,
      {
        payload: {
          key: 'token',
          onLogout,
        },
      },
    ).toPromise();

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(dispatched).toEqual([logoutSuccess()]);
    expect(localStorage.getItem('token')).toBeUndefined();
    expect(localStorage.getItem('refresh_token')).toBeUndefined();
    expect(localStorage.getItem('token_expires_at')).toBeUndefined();
  });

  it('initLogoutProcess fail', async () => {
    const { dispatched, mockStore } = defaultValues();
    const onLogout = jest.fn();

    await runSaga(
      mockStore,
      initLogoutProcessWorker,
      {
        payload: {
          key: 'token',
          onLogout,
        },
      },
    ).toPromise();

    expect(onLogout).toHaveBeenCalledTimes(0);
    expect(dispatched).toEqual([
      logoutFail({ errorMessage: 'token was not found' }),
    ]);
  });

  it('Should fire on GET_USER', () => {
    const gen = getUserWatcher();
    const expected = takeLatest(GET_USER, getUserWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  it('getUser success', async () => {
    api.getUser.mockImplementation(() => ({ name: 'user' }));
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      getUserWorker,
      {
        payload: {
          token: 'token',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([getUserSuccess({ user: { name: 'user' } })]);
  });

  it('getUser fail', async () => {
    api.getUser.mockImplementation(() => { throw new Error('Error'); });
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      getUserWorker,
      {
        payload: {
          token: 'token',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([
      getUserFail({ errorMessage: 'Error' }),
      setAuthError({ status: false }),
    ]);
  });

  it('Should fire on GET_AVAILABLE_DEVICES', () => {
    const gen = getAvailableDevicesWatcher();
    const expected = takeLatest(GET_AVAILABLE_DEVICES, getAvailableDevicesWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  it('getAvailableDevices success', async () => {
    api.getAvailableDevices.mockImplementation(() => (
      [{ type: 'pc' }, { type: 'notebook' }]
    ));
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      getAvailableDevicesWorker,
      {
        payload: {
          token: 'token',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([
      getAvailableDevicesSuccess({ devices: [{ type: 'pc' }, { type: 'notebook' }] }),
    ]);
  });

  it('getAvailableDevices fail', async () => {
    api.getAvailableDevices.mockImplementation(() => { throw new Error('Error'); });
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      getAvailableDevicesWorker,
      {
        payload: {
          token: 'token',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([
      getAvailableDevicesFail({ errorMessage: 'Error' }),
      setAuthError({ status: false }),
    ]);
  });

  it('Should fire on PUT_CURRENT_DEVICE', () => {
    const gen = putCurrentDeviceWatcher();
    const expected = takeLatest(PUT_CURRENT_DEVICE, putCurrentDeviceWorker);
    const actual = gen.next().value;

    expect(actual).toEqual(expected);
  });

  it('putCurrentDevice success', async () => {
    api.putCurrentDevice.mockImplementation(() => ({}));
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      putCurrentDeviceWorker,
      {
        payload: {
          deviceId: 'deviceId',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([putCurrentDeviceSuccess()]);
  });

  it('putCurrentDevice fail', async () => {
    api.putCurrentDevice.mockImplementation(() => { throw new Error('Error'); });
    const { dispatched, mockStore } = defaultValues();

    await runSaga(
      mockStore,
      putCurrentDeviceWorker,
      {
        payload: {
          deviceId: 'deviceId',
        },
      },
    ).toPromise();

    expect(dispatched).toEqual([
      putCurrentDeviceFail({ errorMessage: 'Error' }),
      setAuthError({ status: false }),
    ]);
  });
});
