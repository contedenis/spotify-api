// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function getPlaylists(params) {
  return spotifyApi({
    url: 'me/playlists',
    params,
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}
