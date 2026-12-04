// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function putPlay({ contextUri, deviceId, trackNumber }) {
  return spotifyApi({
    url: 'me/player/play',
    method: 'PUT',
    params: {
      device_id: deviceId,
    },
    data: {
      context_uri: contextUri,
      offset: {
        position: trackNumber - 1,
      },
      position_ms: 0,
    },
  })
    .then(({ data }) => ({ data }))
    .catch(errorHandler);
}
