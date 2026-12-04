// @own
import { toPlayback } from '../index';

jest.mock('axios', () => ({ create: () => ({ interceptors: { request: { use: () => {} } } }) }));

function sdkState({ paused, id, linkedFrom }) {
  return {
    paused,
    track_window: {
      current_track: { id, linked_from: linkedFrom ? { id: linkedFrom } : { id: null } },
    },
  };
}

describe('toPlayback', () => {
  it('reports the playing track and whether it is paused', () => {
    expect(toPlayback(sdkState({ paused: false, id: 't1' }))).toEqual({ paused: false, trackId: 't1' });
    expect(toPlayback(sdkState({ paused: true, id: 't1' }))).toEqual({ paused: true, trackId: 't1' });
  });

  it('uses the clicked id when Spotify plays a relinked copy of the track', () => {
    expect(toPlayback(sdkState({ paused: false, id: 'copy', linkedFrom: 'clicked' })))
      .toEqual({ paused: false, trackId: 'clicked' });
  });

  it('is idle once playback moves to another device', () => {
    expect(toPlayback(null)).toEqual({ paused: true, trackId: null });
  });
});
