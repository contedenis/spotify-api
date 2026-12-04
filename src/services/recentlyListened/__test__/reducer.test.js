// @own
import reducer from '../reducer';
import { GET_RECENTLY_LISTENED_SUCCESS } from '../actionTypes';

function playedTrack(name, images) {
  return {
    track: {
      name,
      album: {
        id: `album-${name}`,
        images,
        name: `Album ${name}`,
        uri: `spotify:album:${name}`,
      },
    },
  };
}

describe('recentlyListened reducer', () => {
  it('uses the widest image even when none is 640px, and copes with none', () => {
    const { list } = reducer(undefined, {
      type: GET_RECENTLY_LISTENED_SUCCESS,
      payload: {
        list: {
          items: [
            playedTrack('a', [{ url: 'wide.jpg', width: 300 }, { url: 'small.jpg', width: 64 }]),
            playedTrack('b', []),
          ],
        },
      },
    });

    expect(list.map(({ albumImage }) => albumImage)).toEqual(['wide.jpg', '']);
  });
});
