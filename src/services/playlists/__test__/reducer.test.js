// @own
import reducer from '../reducer';
import { GET_PLAYLISTS_SUCCESS } from '../actionTypes';

function listAfter(list) {
  return reducer(undefined, { type: GET_PLAYLISTS_SUCCESS, payload: { list } }).list;
}

describe('playlists reducer', () => {
  it('keeps playlists with items in the Feb 2026 shape (`items.total`)', () => {
    expect(listAfter([
      { id: 'mine', items: { total: 3 } },
      { id: 'empty', items: { total: 0 } },
    ]).map(({ id }) => id)).toEqual(['mine']);
  });

  it('drops playlists without items, which the user cannot open', () => {
    expect(listAfter([{ id: 'followed', name: 'Not mine' }])).toEqual([]);
  });

  it('still reads the old `tracks.total` shape', () => {
    expect(listAfter([{ id: 'old', tracks: { total: 2 } }]).map(({ id }) => id)).toEqual(['old']);
  });
});
