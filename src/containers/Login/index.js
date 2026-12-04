// @packages
import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';

// @app
import {
  endLoginProcess,
  initLoginProcess,
  initLogoutProcess,
} from 'services/session/actions';
import Layout from 'containers/Layout';
import LoginButton from 'components/LoginButton';
import generateRandomString from 'utils/generateRandomString';
import logo from 'assets/images/logo.svg';
import { SPOTIFY_STATE } from 'services/session/constants';
import { useAuthContext } from 'components/Context/Auth';

// @own
import { ImageStyled, LogIn } from './styles';

function Login() {
  const dispatch = useDispatch();
  const { authStatus, onLogin, onLogout } = useAuthContext();
  const state = generateRandomString(16);
  const stateKey = SPOTIFY_STATE;

  // Spotify redirects back here with `?code=&state=` (or `?error=`).
  // Runs on mount only: a code can be exchanged once, and `onLogin` changes
  // identity on every AuthProvider render.
  useEffect(() => {
    const { search } = window.location;
    const params = new URLSearchParams(search);
    if (params.has('code') || params.has('error')) {
      dispatch(endLoginProcess({ search, stateKey, onLogin }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, stateKey]);

  function handleLoginClick() {
    dispatch(initLoginProcess({ state, stateKey }));
  }

  function handleLogOutClick() {
    dispatch(initLogoutProcess({ key: 'token', onLogout }));
  }

  return (
    <Layout logIn>
      <LogIn>
        <ImageStyled src={logo} className="App-logo" alt="logo" />
        <LoginButton
          handleLogOutClick={handleLogOutClick}
          handleLoginClick={handleLoginClick}
          isLogged={authStatus}
        />
      </LogIn>
    </Layout>
  );
}

export default Login;
