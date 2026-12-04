// @packages
import { put, takeLatest, call } from 'redux-saga/effects';

// @app
import { setAuthError } from 'services/authError/actions';

import {
  GET_RECENTLY_LISTENED,
} from './actionTypes';
import {
  getRecentlyListenedFail,
  getRecentlyListenedSuccess,
} from './actions';
import {
  getRecentlyListened,
  getTopTracks,
} from './api';
import { SOURCES, TOP_TRACKS_PARAMS } from './constants';

export function* getRecentlyListenedWorker({ payload: { params } }) {
  try {
    const recent = yield call(getRecentlyListened, params);
    if (recent.items && recent.items.length > 0) {
      yield put(getRecentlyListenedSuccess({ list: recent, source: SOURCES.RECENT }));
      return;
    }

    // Spotify sometimes returns an empty play history: show the user's top
    // tracks instead, wrapped in the same `{ items: [{ track }] }` shape.
    const top = yield call(getTopTracks, TOP_TRACKS_PARAMS);
    yield put(getRecentlyListenedSuccess({
      list: { items: (top.items || []).map((track) => ({ track })) },
      source: SOURCES.TOP,
    }));
  } catch ({ message, serverError }) {
    yield put(getRecentlyListenedFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* getRecentlyListenedWatcher() {
  yield takeLatest(GET_RECENTLY_LISTENED, getRecentlyListenedWorker);
}

export default {
  getRecentlyListenedWatcher,
};
