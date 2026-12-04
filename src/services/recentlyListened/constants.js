const DEFAULT_PARAMS = {
  type: 'track',
  limit: 50,
};

// Where the list came from: the play history, or the top tracks used as a
// fallback when Spotify returns an empty history.
const SOURCES = {
  RECENT: 'recent',
  TOP: 'top',
};

const TOP_TRACKS_PARAMS = {
  limit: 50,
  time_range: 'medium_term',
};

export { DEFAULT_PARAMS, SOURCES, TOP_TRACKS_PARAMS };
