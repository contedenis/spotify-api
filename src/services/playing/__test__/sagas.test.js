// @packages
import { runSaga } from 'redux-saga';

// @app
import { setAuthError } from 'services/authError/actions';

// @own
import { putPlayWorker } from '../sagas';
import { putPlayFail, putPlaySuccess } from '../actions';
import { WEB_PLAYER_NOT_READY } from '../constants';
import * as api from '../api';

jest.mock('services/playing/api', () => ({ putPlay: jest.fn() }));

const payload = {
  contextUri: 'spotify:playlist:p1',
  trackId: 't1',
  trackUri: 'spotify:track:t1',
};

async function run(deviceId) {
  const dispatched = [];
  await runSaga(
    {
      dispatch: (action) => dispatched.push(action),
      getState: () => ({ session: { deviceId } }),
    },
    putPlayWorker,
    { payload },
  ).toPromise();
  return dispatched;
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
    const dispatched = await run(null);

    expect(api.putPlay).not.toHaveBeenCalled();
    expect(dispatched).toEqual([
      putPlayFail({ errorMessage: WEB_PLAYER_NOT_READY }),
      setAuthError({ status: false }),
    ]);
  });

  it('plays the clicked track inside its playlist or album on the web player', async () => {
    api.putPlay.mockResolvedValueOnce({ data: '' });

    const dispatched = await run('device-1');

    expect(api.putPlay).toHaveBeenCalledWith({
      contextUri: 'spotify:playlist:p1',
      deviceId: 'device-1',
      trackUri: 'spotify:track:t1',
    });
    expect(dispatched).toEqual([putPlaySuccess({ response: { data: '' } })]);
  });

  it('reports what Spotify rejected', async () => {
    api.putPlay.mockRejectedValueOnce({ message: 'Restriction violated', serverError: false });

    expect(await run('device-1')).toEqual([
      putPlayFail({ errorMessage: 'Restriction violated' }),
      setAuthError({ status: false }),
    ]);
  });
});
