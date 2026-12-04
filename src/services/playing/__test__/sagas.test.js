// @packages
import { runSaga, stdChannel } from 'redux-saga';

// @app
import { GET_TRACK_FAIL, GET_TRACK_SUCCESS } from 'services/track/actionTypes';
import { getTrack } from 'services/track/actions';
import { setAuthError } from 'services/authError/actions';

// @own
import { putPlayWorker } from '../sagas';
import { putPlayFail, putPlaySuccess } from '../actions';
import { WEB_PLAYER_NOT_READY } from '../constants';
import * as api from '../api';

jest.mock('services/playing/api', () => ({ putPlay: jest.fn() }));

const track = { album: { uri: 'spotify:album:1' }, track_number: 3 };

// Runs the worker with a store whose channel lets the test answer GET_TRACK
// the way the track saga would.
function start({ deviceId, onGetTrack }) {
  const channel = stdChannel();
  const dispatched = [];
  const state = { session: { deviceId }, track: { data: null } };
  const task = runSaga(
    {
      channel,
      getState: () => state,
      dispatch: (action) => {
        dispatched.push(action);
        if (action.type === 'GET_TRACK' && onGetTrack) {
          Promise.resolve().then(() => onGetTrack(state, channel));
        }
      },
    },
    putPlayWorker,
    { payload: { trackId: 't1' } },
  );
  return task.toPromise().then(() => dispatched);
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

describe('putPlayWorker', () => {
  it('fails right away when the web player has no device yet', async () => {
    const dispatched = await start({ deviceId: null });

    expect(api.putPlay).not.toHaveBeenCalled();
    expect(dispatched).toEqual([
      putPlayFail({ errorMessage: WEB_PLAYER_NOT_READY }),
      setAuthError({ status: false }),
    ]);
  });

  it('plays the track on the web player device', async () => {
    api.putPlay.mockResolvedValueOnce({ data: '' });

    const dispatched = await start({
      deviceId: 'device-1',
      onGetTrack: (state, channel) => {
        state.track.data = track; // eslint-disable-line no-param-reassign
        channel.put({ type: GET_TRACK_SUCCESS, payload: { track } });
      },
    });

    expect(api.putPlay).toHaveBeenCalledWith({
      contextUri: 'spotify:album:1',
      deviceId: 'device-1',
      trackNumber: 3,
    });
    expect(dispatched).toEqual([
      getTrack({ trackId: 't1' }),
      putPlaySuccess({ response: { data: '' } }),
    ]);
  });

  it('stops instead of hanging when the track cannot be loaded', async () => {
    const dispatched = await start({
      deviceId: 'device-1',
      onGetTrack: (state, channel) => {
        channel.put({ type: GET_TRACK_FAIL, payload: { errorMessage: 'Not found' } });
      },
    });

    expect(api.putPlay).not.toHaveBeenCalled();
    expect(dispatched).toEqual([
      getTrack({ trackId: 't1' }),
      putPlayFail({ errorMessage: 'Not found' }),
      setAuthError({ status: false }),
    ]);
  });
});
