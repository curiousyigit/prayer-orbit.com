# prayer-orbit.com
Visual clock for prayer times

Static site, no build step: `index.html`, `app.css`, `app.js`, `fiqh.js` (what each school says about each prayer's time, shown by the (i) button on the card), `sw.js` and the self-hosted Cairo font in `fonts/`.

## Deploying
- Serve over HTTPS (needed for GPS and the service worker).
- `_headers` carries the CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and the cache rules. Cloudflare Pages and Netlify read it as-is; on any other host set the same headers. `index.html` also has the CSP as a `<meta>` tag as a fallback.
- The app version lives in `version.js` only (About dialog and service-worker cache name). Bump it when icons, fonts or the manifests change. The HTML, JS and CSS are fetched network-first, so they update without a bump.

## Links that carry the setup
The address bar is kept in sync with the settings, so a bookmark or Home Screen app opens with the same setup:
`/?city=london&method=mwl&madhhab=shafii&lang=en` (a custom place adds `&lat=..&lng=..&tz=..`; optional `&hl=seventh|angle`, `&asr=standard|hanafi`, `&digits=arab|latn`).

`?at=15:30`, `?date=YYYY-MM-DD` and `?sel=asr` preview a time, day or prayer, and only work on localhost.

## Notes on the calculation
Times are calculated, not taken from an official timetable. Methods marked "(approx.)" use the authority's twilight angles without its minute adjustments. Where Fajr/Isha by angle don't exist (high latitudes) the one-seventh-of-the-night or angle-based rule is used and the app says so.

What the school changes: the Asr shadow (Hanafi 2x, others 1x; Turkey is Hanafi but follows the official 1x Asr), where the preferred part of Isha ends (a third of the night for Shafi'i and Maliki, the middle for the rest) and of Asr (Shafi'i: shadow twice the object, others: the sun turning yellow). The night (for its middle and its third) is measured from sunset to the next Fajr for Hanafi, Maliki, Shafi'i and Ja'fari, and to sunrise for Hanbali (the madhhab's texts) and General. The card names Asr's and Isha's two parts the way each school does (Hanafi: without karaha / makruh; Shafi'i: choice / jawaz; Maliki and Hanbali: choice / necessity; Ja'fari: choice / necessity, and Asr has no second part). Ja'fari: Asr runs until Maghrib begins (4 degrees), and Dhuhr/Asr and Maghrib/Isha show as shared times. Times that start are rounded up to the minute and times that end are rounded down. A city only gets a default school where one clearly dominates, otherwise "General".
