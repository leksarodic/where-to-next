# Where to Next

One static page for following a flight, made to be sent to the people who worry.

Enter a flight number and date, then share the address. The page shows the route, the aircraft's live position when ADS-B coverage allows it, the scheduled or estimated landing time, and a chart of where the plane is. No account, no app, no server.

Built for GitHub Pages: only static files, no build step.

## What is in the box

```
index.html            the page, SEO metadata, FAQ, and dialogs
styles.css            the warm-paper, signal-red design system
app.js                routing, data, map, share links
og.png                1200×630 boarding-pass social card
icons/                favicon, Apple touch icon, manifest icons
manifest.webmanifest  install metadata
robots.txt            crawler rules
sitemap.xml           single-page sitemap
data/airlines.json    IATA → ICAO fallback for airlines
data/airport-tz.json  airport time zones
data/land.json        Natural Earth 110m land
data/borders.json     Natural Earth 110m borders
.github/workflows/    GitHub Pages deployment
```

## Repository

- Source: [github.com/leksarodic/where-to-next](https://github.com/leksarodic/where-to-next)
- Live page: [leksarodic.github.io/where-to-next](https://leksarodic.github.io/where-to-next/)

## Deploy to GitHub Pages

The repository is already a static site and includes a Pages workflow. Every push to `main` builds and deploys it.

1. Push to `main`.
2. If Pages is not already on, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Watch the **Actions** tab. The site appears at `https://leksarodic.github.io/where-to-next/`.

No build step and no server are needed. All paths are relative, so the page also works from a subpath or a fork.

### Local preview

Do not open `index.html` with `file://`: the browser will block the local JSON files. Run a tiny server instead:

```sh
python3 -m http.server 4173
# then open http://localhost:4173
```

## SEO and sharing

The page ships with a full metadata set: a descriptive title and meta description, canonical URL, Open Graph and Twitter cards, a 1200×630 boarding-pass image, an install manifest, icons, `robots.txt`, `sitemap.xml`, and JSON-LD for the app and the visible FAQ. The social card is `og.png`; the app and FAQ structured data live in `index.html`.

All absolute URLs point at `https://leksarodic.github.io/where-to-next/`. If you fork this to another account or path, update the canonical link, the Open Graph and Twitter URLs, the JSON-LD URLs, `robots.txt`, and `sitemap.xml`.

The FAQ is visible on the landing page and its answers are duplicated in the FAQPage JSON-LD, as search engines expect.

## How it works

- **Route**: [adsbdb](https://adsbdb.com) turns a flight number into an airline, origin, and destination. Answers are cached in `localStorage` for seven days.
- **Live position**: [adsb.lol](https://adsb.lol) is asked for the aircraft using its ADS-B callsign. The callsign comes from adsbdb, a small airline-code table, or an optional AirLabs response. If an airline broadcasts a different callsign, the details dialog accepts a callsign, aircraft registration, or ICAO hex instead.
- **CORS**: adsb.lol does not send CORS headers, so the browser request goes through [cors.dev](https://cors.dev), a free GET/HEAD proxy. Only the callsign is sent. If the proxy is down, the page falls back to a cached position and keeps trying. This is the one third-party dependency that can make live data stop working.
- **Times**: without a key, add scheduled times by hand. They are stored in the share URL, so parents do not need an account or a key. With a free [AirLabs](https://airlabs.co) key, times, terminals, and gates can be filled automatically. The key is stored in `localStorage` and never written into a link.
- **Map**: a small equirectangular Mercator chart drawn from Natural Earth land and border data. The route is a great-circle arc; the solid part is the distance already flown.
- **Departure and ETA**: the arrival is estimated from live ground speed against the remaining great-circle distance, with a 3% routing allowance. The departure is estimated from the distance already flown and the same speed. Scheduled times override both. When the aircraft is quiet, the scheduled times are used instead.

Rate limits are respected with cache layers: routes for 7 days, AirLabs responses for 10 minutes, the last aircraft position for 6 hours, and positions are refreshed about every 20 seconds while the tab is visible.

## Privacy

There are no accounts, cookies, or analytics. The page has no server of its own. The only data sent to third parties:

- the flight number, to adsbdb;
- the callsign, to adsb.lol through cors.dev;
- the flight number and date, to AirLabs, only if you added a key.

The share link contains the flight number, date, route coordinates, callsign, and any times or terminal details you added. It does not contain names, email addresses, or the AirLabs key.

Typefaces are served by Google Fonts, which receives the visitor's IP address. Self-host the WOFF2 files if you want to remove that request; the CSS falls back cleanly to system fonts in the meantime.

## Limits

- ADS-B coverage is terrestrial and community-run. Aircraft can disappear over oceans and remote areas. The page keeps the last position and says how old it is.
- Route databases can be incomplete or out of date, especially for airlines that have changed codes. `AIRLINE_FIXES` in `app.js` is a small correction table; add the airlines you care about.
- Some airlines broadcast a different ADS-B callsign from the flight number. Pegasus PC1161, for example, flies as PGT39JN. Open **Add times → Aircraft not showing?** and enter the callsign, aircraft registration, or ICAO hex. If you add an AirLabs key, an airborne flight is resolved by the aircraft hex automatically and the shared link stores the actual callsign.
- The ETA is an estimate from the last position. It is not an airline status.
- This is a page for family, not an operational or safety tool.
- Social previews are generic: a static page cannot build a different Open Graph card for each flight.
- The free AirLabs plan is 1,000 requests a month. The free cors.dev proxy is shared and can rate-limit a very popular page.

## Data and licences

- Route and airline data: [adsbdb](https://adsbdb.com).
- Live positions: [adsb.lol](https://adsb.lol) open data, fetched through [cors.dev](https://cors.dev).
- Land and country borders: [Natural Earth](https://www.naturalearthdata.com), public domain.
- Airline codes and airport time zones: [OpenFlights](https://openflights.org), ODbL.
- Code: MIT, see `LICENSE`.
- Typefaces: Barlow and IBM Plex Mono, SIL Open Font License, served by Google Fonts.
- Aircraft symbol: Google Material Icons (Apache 2.0).

## Customising

- Brand, headline, example flights, SEO metadata, and the FAQ: `index.html`.
- Palette and type: the tokens at the top of `styles.css` (warm paper, signal red, ink; the dark theme follows `prefers-color-scheme`).
- Social card and icons: replace `og.png` and the PNGs in `icons/`. Keep the Open Graph image at 1200×630.
- Airline corrections: `AIRLINE_FIXES` at the top of `app.js`.
- Aircraft type names: `TYPE_NAMES` in `app.js`.
