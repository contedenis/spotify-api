// @own
import {
  GET_PLAYLISTS,
  GET_PLAYLISTS_FAIL,
  GET_PLAYLISTS_SUCCESS,
} from './actionTypes';

const initialState = {
  errorMessage: null,
  list: [],
  loading: false,
};

// Since Feb 2026 the playlist's `tracks` field is called `items`, and it is only
// present for playlists the user owns or collaborates on: the others cannot be
// opened either (GET /playlists/{id}/items answers 403), so they are dropped.
function getTotal(playlist) {
  return playlist.items?.total ?? playlist.tracks?.total ?? 0;
}

function removeEmpty(payload) {
  return payload.filter((playlist) => getTotal(playlist) > 0);
}

export default function reducer(state = initialState, { type, payload }) {
  switch (type) {
    case GET_PLAYLISTS:
      return {
        ...state,
        loading: true,
      };
    case GET_PLAYLISTS_FAIL:
      return {
        ...state,
        errorMessage: payload.errorMessage,
        loading: false,
      };
    case GET_PLAYLISTS_SUCCESS:
      return {
        ...state,
        list: removeEmpty(payload.list),
        loading: false,
      };
    default:
      return state;
  }
}
