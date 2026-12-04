// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function getTracksList(id, params) {
  return spotifyApi({
    url: `albums/${id}`,
    params,
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}

export function getPlaylistTracks(id, params) {
  return spotifyApi({
    // Renamed from /tracks in Feb 2026.
    url: `playlists/${id}/items`,
    params,
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}
