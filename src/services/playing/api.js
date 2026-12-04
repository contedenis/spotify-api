// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

// Plays `trackUri` inside its context (album or playlist), so playback goes on
// with the rest of that album or playlist.
export function putPlay({ contextUri, deviceId, trackUri }) {
  return spotifyApi({
    url: 'me/player/play',
    method: 'PUT',
    params: {
      device_id: deviceId,
    },
    data: {
      context_uri: contextUri,
      offset: {
        uri: trackUri,
      },
      position_ms: 0,
    },
  })
    .then(({ data }) => ({ data }))
    .catch(errorHandler);
}
