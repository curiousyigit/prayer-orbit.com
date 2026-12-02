# prayer-orbit.com
Visual clock for prayer times

Static site, no build step: `index.html`, `app.css`, `app.js`, `sw.js` and the self-hosted Cairo font in `fonts/`.

## Deploying
- Serve over HTTPS (needed for GPS and the service worker).
- `_headers` carries the CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and the cache rules. Cloudflare Pages and Netlify read it as-is; on any other host set the same headers. `index.html` also has the CSP as a `<meta>` tag as a fallback.
- The app version lives in `version.js` only (About dialog and service-worker cache name). Bump it when icons, fonts or the manifests change. The HTML, JS and CSS are fetched network-first, so they update without a bump.

## Links that carry the setup
The address bar is kept in sync with the settings, so a bookmark or Home Screen app opens with the same setup:
`/?city=london&method=mwl&madhhab=shafii&lang=en` (a custom place adds `&lat=..&lng=..&tz=..`; optional `&hl=seventh|angle`, `&digits=arab|latn`).

`?at=15:30`, `?date=YYYY-MM-DD` and `?sel=asr` preview a time, day or prayer, and only work on localhost.

## Notes on the calculation
Times are calculated, not taken from an official timetable. Methods marked "(approx.)" use the authority's twilight angles without its minute adjustments. Where Fajr/Isha by angle don't exist (high latitudes) the one-seventh-of-the-night or angle-based rule is used and the app says so.
