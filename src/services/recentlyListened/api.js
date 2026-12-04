// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function getRecentlyListened(params) {
  return spotifyApi({
    url: 'me/player/recently-played',
    params,
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}

export function getTopTracks(params) {
  return spotifyApi({
    url: 'me/top/tracks',
    params,
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}
