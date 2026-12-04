// @packages
import { runSaga } from 'redux-saga';

// @own
import { getRecentlyListenedWorker } from '../sagas';
import { getRecentlyListenedSuccess } from '../actions';
import { SOURCES, TOP_TRACKS_PARAMS } from '../constants';
import * as api from '../api';

jest.mock('services/recentlyListened/api', () => ({
  getRecentlyListened: jest.fn(),
  getTopTracks: jest.fn(),
}));

async function run() {
  const dispatched = [];
  await runSaga(
    { dispatch: (action) => dispatched.push(action), getState: () => ({}) },
    getRecentlyListenedWorker,
    { payload: { params: { limit: 50 } } },
  ).toPromise();
  return dispatched;
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('getRecentlyListenedWorker', () => {
  it('uses the play history when it has tracks', async () => {
    const history = { items: [{ track: { name: 'a' } }] };
    api.getRecentlyListened.mockResolvedValueOnce(history);

    expect(await run()).toEqual([
      getRecentlyListenedSuccess({ list: history, source: SOURCES.RECENT }),
    ]);
    expect(api.getTopTracks).not.toHaveBeenCalled();
  });

  it('falls back to top tracks when the history is empty', async () => {
    api.getRecentlyListened.mockResolvedValueOnce({ items: [] });
    api.getTopTracks.mockResolvedValueOnce({ items: [{ name: 'top' }] });

    expect(await run()).toEqual([
      getRecentlyListenedSuccess({
        list: { items: [{ track: { name: 'top' } }] },
        source: SOURCES.TOP,
      }),
    ]);
    expect(api.getTopTracks).toHaveBeenCalledWith(TOP_TRACKS_PARAMS);
  });
});
