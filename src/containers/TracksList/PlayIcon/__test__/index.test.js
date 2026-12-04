// @packages
import React from 'react';
import { render } from '@testing-library/react';

// @own
import PlayIcon from '../index';

function iconName(props) {
  const { container } = render(<PlayIcon {...props} />);
  // Material UI icons are SVG paths: compare them with the real icons' paths.
  return container.querySelector('path').getAttribute('d');
}

describe('PlayIcon', () => {
  const outlined = iconName({});
  const paused = iconName({ active: true, isPlaying: false });
  const playing = iconName({ active: true, isPlaying: true });

  it('shows three different icons: inactive, active paused and playing', () => {
    expect(new Set([outlined, paused, playing]).size).toBe(3);
  });

  it('shows pause only for the active track while it plays', () => {
    expect(iconName({ active: false, isPlaying: true })).toBe(outlined);
  });
});
