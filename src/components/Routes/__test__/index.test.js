// @packages
import React from 'react';
import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';

// @app
import { AuthContext } from 'components/Context/Auth';

// @own
import Routes from '../index';

// Me pulls in the whole dashboard; the routes only need to know it rendered.
jest.mock('pages/Me', () => () => 'Me page');

const store = configureStore([])({});

function renderAt(path, { authStatus }) {
  return render(
    <Provider store={store}>
      <AuthContext.Provider value={{ authStatus, onLogin: jest.fn(), onLogout: jest.fn() }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes />
        </MemoryRouter>
      </AuthContext.Provider>
    </Provider>,
  );
}

describe('Routes', () => {
  it('shows the login screen on a private route when logged out', () => {
    renderAt('/', { authStatus: false });

    expect(screen.getByRole('button', { name: /login to spotify/i })).toBeInTheDocument();
    expect(screen.queryByText('Me page')).not.toBeInTheDocument();
  });

  it.each([
    '/',
    '/playlist?id=p1',
    '/recent-played?id=a1',
  ])('shows the dashboard on %s when logged in', (path) => {
    renderAt(path, { authStatus: true });

    expect(screen.getByText('Me page')).toBeInTheDocument();
  });

  it.each([true, false])('shows a 404 for an unknown path (logged in: %s)', (authStatus) => {
    renderAt('/does-not-exist', { authStatus });

    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
  });
});
