// @own
import {
  PUT_PLAY,
  PUT_PLAY_FAIL,
  PUT_PLAY_SUCCESS,
} from './actionTypes';

function putPlay({ contextUri, trackId, trackUri }) {
  return {
    type: PUT_PLAY,
    payload: {
      contextUri,
      trackId,
      trackUri,
    },
  };
}

function putPlayFail({ errorMessage }) {
  return {
    type: PUT_PLAY_FAIL,
    payload: {
      errorMessage,
    },
  };
}

function putPlaySuccess({ response }) {
  return {
    type: PUT_PLAY_SUCCESS,
    payload: {
      response,
    },
  };
}

export {
  putPlay,
  putPlayFail,
  putPlaySuccess,
};
