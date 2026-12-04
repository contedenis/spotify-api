// @packages
import { createContext, useContext } from 'react';

// What the browser's web player is doing, as reported by the Web Playback SDK.
export const IDLE_PLAYBACK = {
  paused: true,
  trackId: null,
};

export const PlayerContext = createContext({
  playback: IDLE_PLAYBACK,
  player: null,
});

export const usePlayerContext = () => useContext(PlayerContext);
