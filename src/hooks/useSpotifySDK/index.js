// @packages
import { useEffect, useState } from 'react';

// @app
import useScript from 'hooks/useScript';
import { IDLE_PLAYBACK } from 'components/Context/Player';
import { getValidAccessToken } from 'services/session/auth';

// The SDK calls this global once it is ready. Define it before the script
// loads, so the moment is never missed however late the user logs in.
const sdkReady = new Promise((resolve) => {
  window.onSpotifyWebPlaybackSDKReady = resolve;
});

// Reduces the SDK's state to what the UI needs. `state` is null once playback
// moves to another device. A relinked track (another market's copy) reports
// the id the user clicked in `linked_from`.
export function toPlayback(state) {
  const current = state?.track_window?.current_track;
  if (!current) {
    return IDLE_PLAYBACK;
  }
  return {
    paused: state.paused,
    trackId: current.linked_from?.id || current.id,
  };
}

function useSpotifySDK({ token }) {
  const [loaded, error] = useScript('https://sdk.scdn.co/spotify-player.js');
  const [deviceId, setDeviceId] = useState(null);
  const [player, setPlayer] = useState(null);
  const [playback, setPlayback] = useState(IDLE_PLAYBACK);
  // Only logging in or out matters here: a refreshed token must not rebuild the player.
  const isLoggedIn = Boolean(token);

  useEffect(() => {
    if (!loaded || error || !isLoggedIn) {
      return undefined;
    }

    let instance = null;
    let cancelled = false;

    sdkReady.then(() => {
      if (cancelled) return;

      instance = new window.Spotify.Player({
        name: 'My Web Player',
        getOAuthToken: (cb) => {
          getValidAccessToken().then(cb).catch(() => undefined);
        },
      });

      // Error handling
      instance.addListener('initialization_error', ({ message }) => { console.error(message); });
      instance.addListener('authentication_error', ({ message }) => { console.error(message); });
      instance.addListener('account_error', ({ message }) => { console.error(message); });
      instance.addListener('playback_error', ({ message }) => { console.error(message); });

      instance.addListener('player_state_changed', (state) => setPlayback(toPlayback(state)));

      /* eslint-disable no-console */
      instance.addListener('ready', ({ device_id: id }) => {
        console.info('Web player ready, device', id);
        setDeviceId(id);
      });
      instance.addListener('not_ready', ({ device_id: id }) => {
        console.warn('Web player went offline, device', id);
        setDeviceId(null);
      });
      /* eslint-enable no-console */

      instance.connect().then((connected) => {
        if (!connected) {
          // eslint-disable-next-line no-console
          console.error('Web player could not connect to Spotify');
        }
      });
      setPlayer(instance);
    });

    return () => {
      cancelled = true;
      if (instance) {
        instance.disconnect();
      }
      setDeviceId(null);
      setPlayer(null);
      setPlayback(IDLE_PLAYBACK);
    };
  }, [loaded, error, isLoggedIn]);

  return { deviceId, player, playback };
}

export default useSpotifySDK;
