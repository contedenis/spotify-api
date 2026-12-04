// @packages
import { put, takeLatest, call } from 'redux-saga/effects';

// @app
import { setAuthError } from 'services/authError/actions';

// @own
import {
  AUTHENTICATION_ERROR,
  CODE_VERIFIER_KEY,
  REDIRECCION_ERROR,
} from './constants';
import {
  END_LOGIN_PROCESS,
  GET_AVAILABLE_DEVICES,
  GET_USER,
  INIT_LOGIN_PROCESS,
  INIT_LOGOUT_PROCESS,
  PUT_CURRENT_DEVICE,
} from './actionTypes';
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
} from './actions';
import {
  getAvailableDevices,
  getUser as getUserApi,
  putCurrentDevice,
} from './api';
import { buildAuthorizeUrl, exchangeCode } from './auth';
import { generateCodeChallenge, generateCodeVerifier } from './pkce';
import { clearTokens, saveTokens } from './tokenStorage';

export function* initLoginProcessWorker({ payload: { state, stateKey } }) {
  try {
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = yield call(generateCodeChallenge, codeVerifier);

    localStorage.setItem(stateKey, state);
    localStorage.setItem(CODE_VERIFIER_KEY, codeVerifier);

    window.location.assign(buildAuthorizeUrl({ codeChallenge, state }));
  } catch (e) {
    yield put(loginFail({ errorMessage: REDIRECCION_ERROR }));
  }
}

export function* initLoginProcessWatcher() {
  yield takeLatest(INIT_LOGIN_PROCESS, initLoginProcessWorker);
}

export function* endLoginProcessWorker({ payload: { search, stateKey, onLogin } }) {
  try {
    const params = new URLSearchParams(search);
    const code = params.get('code');
    const error = params.get('error');
    const state = params.get('state');
    const storedState = localStorage.getItem(stateKey);
    const codeVerifier = localStorage.getItem(CODE_VERIFIER_KEY);

    // A code can be exchanged only once: drop it from the URL and from
    // storage before anything async, so a re-render cannot send it again.
    window.history.replaceState({}, document.title, '/');
    localStorage.removeItem(stateKey);
    localStorage.removeItem(CODE_VERIFIER_KEY);

    if (error || !code || !state || state !== storedState || !codeVerifier) {
      throw new Error(AUTHENTICATION_ERROR);
    }

    const tokens = yield call(exchangeCode, { code, codeVerifier });
    saveTokens(tokens);
    yield put(loginSuccess());
    yield put(getUser({ token: tokens.access_token }));
    onLogin(true);
  } catch ({ message, serverError = false }) {
    yield put(loginFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* endLoginProcessWatcher() {
  yield takeLatest(END_LOGIN_PROCESS, endLoginProcessWorker);
}

export function* initLogoutProcessWorker({ payload: { key, onLogout } }) {
  try {
    const token = localStorage.getItem(key);
    if (token) {
      clearTokens();
      window.history.pushState({}, document.title, '');
      onLogout();
      yield put(logoutSuccess());
    } else {
      throw new Error(`${key} was not found`);
    }
  } catch ({ message }) {
    yield put(logoutFail({ errorMessage: message }));
  }
}

export function* initLogoutProcessWatcher() {
  yield takeLatest(INIT_LOGOUT_PROCESS, initLogoutProcessWorker);
}

export function* getUserWorker() {
  try {
    const payload = yield call(getUserApi);
    yield put(getUserSuccess({ user: payload }));
  } catch ({ message, serverError = false }) {
    yield put(getUserFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* getUserWatcher() {
  yield takeLatest(GET_USER, getUserWorker);
}

export function* getAvailableDevicesWorker() {
  try {
    const payload = yield call(getAvailableDevices);
    yield put(getAvailableDevicesSuccess({ devices: payload }));
  } catch ({ message, serverError = false }) {
    yield put(getAvailableDevicesFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* getAvailableDevicesWatcher() {
  yield takeLatest(GET_AVAILABLE_DEVICES, getAvailableDevicesWorker);
}

export function* putCurrentDeviceWorker({ payload: { deviceId } }) {
  try {
    yield call(putCurrentDevice, deviceId);
    yield put(putCurrentDeviceSuccess());
  } catch ({ message, serverError = false }) {
    yield put(putCurrentDeviceFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* putCurrentDeviceWatcher() {
  yield takeLatest(PUT_CURRENT_DEVICE, putCurrentDeviceWorker);
}

export default {
  endLoginProcessWatcher,
  getAvailableDevicesWatcher,
  getUserWatcher,
  initLoginProcessWatcher,
  initLogoutProcessWatcher,
  putCurrentDeviceWatcher,
};
