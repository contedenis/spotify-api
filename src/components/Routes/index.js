// @packages
import React from 'react';
import { Route, Switch } from 'react-router-dom';

// @app
import Me from 'pages/Me';
import PrivateRoute from 'components/PrivateRoute';

// The paths the app links to; the album or playlist id travels as `?id=`.
const meRoutes = [
  '/',
  '/playlist',
  '/recent-played',
];

function Routes() {
  return (
    <Switch>
      <PrivateRoute exact path={meRoutes} component={Me} />
      <Route render={() => <h1>404: Page not found</h1>} />
    </Switch>
  );
}

export default Routes;
