# WCA Wrapped

One competitor's year at World Cube Association competitions, on one page made for a phone.
Sign in with a WCA account, or type a WCA ID, and read the year from top to bottom. There
is one for 2026, 2025 and 2024. The address of a year opens it for anybody.

A static React app. It has no server of its own:

- the year comes from the `GET /api/wrapped/:personId/:year` endpoint of a
  [wca_db](https://github.com/maxidragon/wca_db) server, which computes everybody's year ahead of
  time from the WCA results export;
- the photos come from the public WCA API, and so does the group somebody was in
  when the round of their best solve had several scrambles;
- signing in goes through the WCA, and only tells the page whose year to open. The wca_db server
  trades the code the WCA sends back for the name and the WCA ID, which the page keeps in
  `localStorage`.

## Running it

```sh
npm install
npm run dev
```

The development server answers for wca_db with the files in `fixtures/`, and signs you in without
the WCA, so nothing else has to run. Everybody in them is invented:

| WCA ID | Whose year it is |
| --- | --- |
| `2017XMPL01` | a competitor with a full year, who also organized |
| `2017XMPM03` | a competitor who also delegated |
| `2012XMPD01` | a Delegate who did not compete |
| `2026XMPN01` | somebody with a first competition |

To read real years, point the app at a wca_db server, and give it the client ID of the WCA
application that server uses:

```sh
VITE_WCA_DB_URL=http://localhost:3001 VITE_WCA_CLIENT_ID=… npm run dev
```

Set both or neither: a real server does not know the sign-in of the development server. The
application has to list `http://localhost:5173/wca-wrapped/` among its redirect addresses, so the
development server has to run on port 5173.

`npm test`, `npm run lint` and `npm run build` are what CI runs.

## Deployment

Every push to `main` is built and published to GitHub Pages, once two repository
variables are set. Until then the deployment is skipped. In the repository's settings,
under Pages, the source has to be "GitHub Actions".

- `WCA_DB_URL`: the public address of the wca_db server, without a slash at the end.
- `WCA_CLIENT_ID`: the client ID of the WCA application that server uses. It is public. The
  application has to list the address of the published page, with the slash at the end, among its
  redirect addresses.

## Where things are

- `src/wrapped/years.ts` lists the years on offer. A new one is added there by hand, after wca_db has
  computed it.
- `src/wrapped/format.ts` describes the data. A page is only drawn from data that fits it.
- `src/session/` signs people in and remembers who they are.
- `src/wrapped/scramble-group.ts` finds the scramble of a person's group in the WCIF of a competition.
- `src/screens/` has one file for each screen, `src/timer/` the timer at the bottom.
- `src/text/` turns numbers and dates into words.
- `src/map/` draws the route of a year. The land under it is a chunk of its own, loaded with the map.
- `src/picture/` draws the pictures to share on a canvas. There is one file in `cards/` for each.
- `dev/` holds the Vite plugins: the stand-in for wca_db, the land of the map (from Natural Earth)
  and the licence list.
