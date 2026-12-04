// @packages
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';

// @app
import {
  cleanTracksList,
  getPlaylistTracks,
  getTracksList,
} from 'services/tracksList/actions';
import { putPlay } from 'services/playing/actions';
import useQuery from 'hooks/useQuery';
import { usePlayerContext } from 'components/Context/Player';
import {
  selectTrackListOffset,
  selectTracksList,
  selectTracksListLoading,
  selectTracksListTotal,
} from 'services/tracksList/selectors';

// @own
import Content from './Content';
import EmptyState from './EmptyState';
import { Container, SpinnerStyled, TracksListStyled } from './styles';
import { DEFAULT_PARAMS } from './constants';

function TracksList() {
  const [trackId, setTrackId] = useState(false);
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const query = useQuery();
  const id = query.get('id') || null;
  const tracksList = useSelector(selectTracksList);
  const hasTracks = tracksList && tracksList.tracks && tracksList.tracks.length > 0;
  const isLoading = useSelector(selectTracksListLoading);
  const offset = useSelector(selectTrackListOffset);
  const total = useSelector(selectTracksListTotal);
  const { player, playback } = usePlayerContext();

  function getAction(nextPage) {
    const newOffset = nextPage
      ? offset + DEFAULT_PARAMS.limit
      : DEFAULT_PARAMS.offset;
    const params = {
      ...DEFAULT_PARAMS,
      offset: newOffset,
    };

    if (pathname === '/recent-played') {
      dispatch(getTracksList({ id, nextPage, params }));
    } else if (pathname === '/playlist') {
      dispatch(getPlaylistTracks({ id, nextPage, params }));
    }
  }

  useEffect(() => {
    if (id) {
      dispatch(cleanTracksList());
      getAction();
    }
  }, [id]);

  // The track the player reports wins over the one last clicked, so the
  // highlight follows playback when the album moves on to the next song.
  const activeTrackId = playback.trackId || trackId;
  const isPlaying = !playback.paused && Boolean(playback.trackId);

  // What a click plays: the open playlist or album, from the clicked track on.
  const contextUri = pathname === '/playlist'
    ? `spotify:playlist:${id}`
    : `spotify:album:${id}`;

  function onClick(track) {
    // Clicking the song that is loaded in the player pauses or resumes it.
    if (player && track.id === playback.trackId) {
      player.togglePlay();
      return;
    }
    setTrackId(track.id);
    dispatch(putPlay({ contextUri, trackId: track.id, trackUri: track.uri }));
  }

  // Not memoized: it must read the current offset, id and path every time.
  function onNext() {
    getAction(true);
  }

  return (
    <TracksListStyled>
      <Container loading={isLoading}>
        <SpinnerStyled loading={isLoading}>
          {id && hasTracks ? (
            <Content
              isPlaying={isPlaying}
              onClick={onClick}
              onNext={onNext}
              total={total}
              trackId={activeTrackId}
              tracksList={tracksList}
            />
          ) : (
            <EmptyState>
              no tracks found
            </EmptyState>
          )}
        </SpinnerStyled>
      </Container>
    </TracksListStyled>
  );
}

export default TracksList;
