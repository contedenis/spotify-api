// @packages
import { spotifyApi } from 'utils/requestHelper';
import { errorHandler } from 'utils/errorHandler';

export function getUser() {
  return spotifyApi({
    url: 'me',
  })
    .then(({ data }) => data)
    .catch(errorHandler);
}

export function getAvailableDevices() {
  return spotifyApi({
    url: 'me/player/devices',
  })
    .then(({ data }) => data.devices)
    .catch(errorHandler);
}

export function putCurrentDevice(deviceId) {
  return spotifyApi({
    url: 'me/player',
    method: 'put',
    data: {
      device_ids: [
        deviceId,
      ],
    },
  })
    .then(({ data }) => data.devices)
    .catch(errorHandler);
}
