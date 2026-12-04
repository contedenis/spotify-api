# Spotify Music Dashboard

A personal music dashboard built on the [Spotify Web API](https://developer.spotify.com/documentation/web-api).
Log in with your Spotify account to see your profile, your recently played (or top) tracks and your
playlists, and play any song right in the browser through the
[Web Playback SDK](https://developer.spotify.com/documentation/web-playback-sdk).

I built it in 2020 to learn Redux-Saga and the Spotify APIs, and revisited it in 2026 to make it work
again after Spotify changed its authentication and its Web API (see [Revisited in 2026](#revisited-in-2026)).

## Features

- **Spotify login** with OAuth 2.0 Authorization Code + PKCE, no backend and no client secret.
  Access tokens are refreshed automatically before they expire.
- **Profile card** with your name, country and picture.
- **Recently played tracks** in a carousel. When Spotify returns an empty history, it falls back
  to your top tracks.
- **Playlists** you own or collaborate on, as flip cards.
- **Track list** for any album or playlist, with infinite scroll.
- **In-browser playback**: the app registers itself as a Spotify Connect device and plays the
  album or playlist from the track you click. Click the playing track again to pause or resume;
  the icons follow the real player state, even when you pause from another device.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 16 (hooks), styled-components 5, Material UI icons, react-slick |
| State | Redux 4 + Redux-Saga 1, `react-redux` hooks |
| Routing | React Router 5 |
| HTTP | axios, with an interceptor that attaches and refreshes the access token |
| Auth | OAuth 2.0 Authorization Code with PKCE (Web Crypto for the S256 challenge) |
| Playback | Spotify Web Playback SDK |
| Tests | Jest + Testing Library (via Create React App) |
| Tooling | Create React App 3, pnpm |

## How it is organised

```
src/
├── components/   Presentational building blocks (Card, Chip, Image, Text, Spinner…)
│   └── Context/  Auth and Player React contexts
├── containers/   Connected sections of the page (UserCard, ListAlbums, Playlists, TracksList…)
├── pages/        Route-level screens (Login, Me)
├── hooks/        useSpotifySDK, useScript, useQuery, useClickOutside
├── services/     One folder per domain: actionTypes, actions, api, reducer, sagas, selectors
│   ├── session/  Login (PKCE), token storage and refresh, user and devices
│   ├── playing/  Starting playback on the web player
│   ├── playlists/, recentlyListened/, tracksList/, authError/
├── store/        Store setup, root reducer and root saga
└── utils/        axios instance, error handling, random strings
```

Each domain in `services/` follows the same shape: components dispatch an action, a saga calls
the API and dispatches a success or failure action, the reducer stores the result and selectors
read it back.

### Login flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    participant S as accounts.spotify.com
    U->>A: Login to Spotify
    A->>A: Create code_verifier and S256 code_challenge, store state + verifier
    A->>S: /authorize?response_type=code&code_challenge=…&state=…
    S->>U: Consent screen
    S->>A: Redirect back with ?code=…&state=…
    A->>A: Check state, remove the code from the URL
    A->>S: POST /api/token (code + code_verifier)
    S->>A: access_token, refresh_token, expires_in
    Note over A: Every Web API call goes through an axios interceptor that<br/>refreshes the token a minute before it expires
```

## Running it locally

Requirements:

- Node.js 17 or later, and [pnpm](https://pnpm.io).
- A **Spotify Premium** account: the Web Playback SDK only plays for Premium users, and Spotify
  requires the app owner to have Premium.
- A browser with Widevine (Chrome, Edge, Firefox). In Brave, allow Widevine when it asks, or turn it
  on in `brave://settings/extensions`.

Steps:

1. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard):
   - **Redirect URIs**: `http://127.0.0.1:3000` (Spotify no longer accepts `localhost`; loopback
     IPs are allowed over HTTP). Add your production URL too if you deploy it.
   - **APIs used**: Web API and Web Playback SDK.
2. Put its client ID in `.env.local` (no client secret is needed with PKCE):

   ```
   REACT_APP_SPOTIFY_CLIENT_ID=your_client_id
   ```

   `REACT_APP_SPOTIFY_REDIRECT_URI` overrides the redirect URI if you need another one.
3. Install and start:

   ```
   pnpm install
   pnpm start
   ```

4. Open http://127.0.0.1:3000 (not `localhost`: the login state is stored per origin).

| Script | What it does |
| --- | --- |
| `pnpm start` | Development server on http://127.0.0.1:3000 |
| `pnpm test` | Jest in watch mode (`CI=true pnpm test` runs once) |
| `pnpm build` | Production build in `build/` |

The scripts pass `--openssl-legacy-provider` because webpack 4, used by Create React App 3, needs it
on Node 17+.

## Revisited in 2026

The app was private and untouched from 2020 until 2026. By then Spotify had changed enough that
login and most screens no longer worked:

- **Implicit grant removed** (November 2025). Login moved to Authorization Code + PKCE, with
  refresh tokens and an axios interceptor instead of passing a token to every API call.
- **Redirect URIs**: `http://localhost` is no longer accepted, so development runs on
  `http://127.0.0.1:3000`.
- **Web API changes for Development Mode apps** (February 2026): a playlist's `tracks` field is
  now `items`, playlist tracks come from `/playlists/{id}/items` with `item` instead of `track`, and
  only playlists you own or collaborate on return their contents.
- **Playback** now targets the web player directly (`PUT /me/player/play?device_id=…`), plays the
  album or playlist as context, and supports pause and resume.
- **Tooling**: yarn replaced by pnpm, and the build runs on current Node versions.

Details are in the [February 2026 migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)
and the [OAuth migration notice](https://developer.spotify.com/blog/2025-10-14-reminder-oauth-migration-27-nov-2025).

## Limitations

- **Development Mode**: Spotify only lets up to 5 users that the app owner adds in the dashboard
  log in to a Development Mode app. A public demo would need Spotify's extended quota.
- **Recently played** sometimes comes back empty from Spotify even for active accounts; the app
  then shows your top tracks instead.
- **Playlists** you only follow are hidden, because Spotify no longer returns their contents to
  Development Mode apps.
- The codebase still uses its 2020 stack (Create React App 3, React 16). Moving to Vite and
  current React is the natural next step.

## License

[MIT](LICENSE) © 2020-2026 contedenis. Spotify is a trademark of Spotify AB; this project is not affiliated with or endorsed by Spotify.
