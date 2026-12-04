// @packages
import React from 'react';
import PropTypes from 'prop-types';

// @own
import {
  PauseIconStyled,
  PlayIconOutlinedStyled,
  PlayIconStyled,
} from './styles';

// The active track shows pause while it plays and a filled play icon while
// paused (a click toggles it); every other track shows an outlined play icon.
function PlayIcon({ active, isPlaying }) {
  if (!active) {
    return <PlayIconOutlinedStyled />;
  }
  return isPlaying ? <PauseIconStyled /> : <PlayIconStyled />;
}

PlayIcon.defaultProps = {
  active: false,
  isPlaying: false,
};

PlayIcon.propTypes = {
  active: PropTypes.bool,
  isPlaying: PropTypes.bool,
};

export default PlayIcon;
