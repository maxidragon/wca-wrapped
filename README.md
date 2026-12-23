# WCA Wrapped

One competitor's year at World Cube Association competitions, on one page made for a phone.
Type a name or a WCA ID and read it from top to bottom.

A static React app. It has no server of its own:

- the year comes from the `GET /api/wrapped/:personId/:year` endpoint of a
  [wca_db](https://github.com/maxidragon/wca_db) server, which computes everybody's year ahead of
  time from the WCA results export;
- the search by name and the photos come from the public WCA API, and so does the group somebody
  was in when the round of their best solve had several scrambles.

## Running it

```sh
npm install
npm run dev
```

The development server answers for wca_db with the files in `fixtures/`, so nothing else has to
run. Everybody in them is invented:

| WCA ID | Whose year it is |
| --- | --- |
| `2017XMPL01` | a competitor with a full year |
| `2017XMPM03` | a competitor who also delegated |
| `2012XMPD01` | a Delegate who did not compete |
| `2026XMPN01` | somebody with a first competition |

To read real years, point the app at a wca_db server: `VITE_WCA_DB_URL=http://localhost:3001 npm run dev`.

`npm test`, `npm run lint` and `npm run build` are what CI runs.

## Deployment

Every push to `main` is built and published to the `gh-pages` branch, once the repository variable
`WCA_DB_URL` holds the public address of the wca_db server. Until then the deployment is skipped.

## Where things are

- `src/wrapped/format.ts` describes the data. A page is only drawn from data that fits it.
- `src/wrapped/scramble-group.ts` finds the scramble of a person's group in the WCIF of a competition.
- `src/screens/` has one file for each screen, `src/timer/` the timer at the bottom.
- `src/text/` turns numbers and dates into words.
- `src/map/` draws the route of a year. The land under it is a chunk of its own, loaded with the map.
- `src/picture/` draws the year on a canvas, for sharing.
- `dev/` holds the Vite plugins: the stand-in for wca_db, the land of the map (from Natural Earth)
  and the licence list.
