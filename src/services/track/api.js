// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function getTrack(trackId) {
  return spotifyApi({
    url: `tracks/${trackId}`,
  })
    .then(({ data }) => ({ data }))
    .catch(errorHandler);
}
