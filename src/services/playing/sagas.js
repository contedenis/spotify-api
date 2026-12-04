// @packages
import {
  call,
  put,
  race,
  select,
  take,
  takeLatest,
} from 'redux-saga/effects';

// @app
import { GET_TRACK_FAIL, GET_TRACK_SUCCESS } from 'services/track/actionTypes';
import { getTrack } from 'services/track/actions';
import { selectContextUriTrack, selectTrackNumber } from 'services/track/selectors';
import { selectDeviceId } from 'services/session/selectors';
import { setAuthError } from 'services/authError/actions';

// @own
import { PUT_PLAY } from './actionTypes';
import { putPlay } from './api';
import { putPlayFail, putPlaySuccess } from './actions';
import { WEB_PLAYER_NOT_READY } from './constants';

export function* putPlayWorker({ payload: { trackId } }) {
  try {
    // The browser's own player (Web Playback SDK) must have registered first.
    const deviceId = yield select(selectDeviceId);
    if (!deviceId) {
      throw new Error(WEB_PLAYER_NOT_READY);
    }

    yield put(getTrack({ trackId }));
    const { failure } = yield race({
      success: take(GET_TRACK_SUCCESS),
      failure: take(GET_TRACK_FAIL),
    });
    if (failure) {
      // The track saga already reported the error.
      throw new Error(failure.payload.errorMessage);
    }

    const uri = yield select(selectContextUriTrack);
    const trackNumber = yield select(selectTrackNumber);
    // Targeting the device in the play call activates it as well, so no
    // separate transfer (PUT /me/player) is needed.
    const response = yield call(putPlay, { contextUri: uri, deviceId, trackNumber });
    yield put(putPlaySuccess({ response }));
  } catch ({ message, serverError = false }) {
    // eslint-disable-next-line no-console
    console.error('Playback failed:', message);
    yield put(putPlayFail({ errorMessage: message }));
    yield put(setAuthError({ status: serverError }));
  }
}

export function* putPlayWatcher() {
  yield takeLatest(PUT_PLAY, putPlayWorker);
}

export default {
  putPlayWatcher,
};
