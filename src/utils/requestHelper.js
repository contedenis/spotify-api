// @ Packages
import Axios from 'axios';

// @app
import { getValidAccessToken } from 'services/session/auth';

const createAxiosInstance = () => {
  const instance = Axios.create({
    baseURL: 'https://api.spotify.com/v1',
    timeout: 30000,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  // Every Web API call carries a fresh token, refreshed on the way if needed.
  instance.interceptors.request.use(async (config) => {
    const token = await getValidAccessToken();
    return {
      ...config,
      headers: {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      },
    };
  });

  return instance;
};

const spotifyApi = createAxiosInstance();

export {
  spotifyApi,
};
