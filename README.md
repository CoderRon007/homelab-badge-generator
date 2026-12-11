# Coder HomeLab Badge Generator

Live: https://coderron007.github.io/homelab-badge-generator/

A dark-mode web page for the Coder HomeLab community. Upload a photo, fill in Name, GitHub username (optional), Infrastructure and Hardware, pick why you homelab (Control, Learning, Customization, Privacy, Mastery, Experimentation), and download a conference-style badge as a 1080x1620 PNG.

## Privacy

- Unlock form: visitors enter their name and email and agree to the [Coder community guidelines](https://coder.com/docs/about/contributing/CODE_OF_CONDUCT) before using the generator. On Vercel, the sign-up and the badge text are saved for Coder (see Backend below) and the overlay links the [Coder privacy policy](https://coder.com/legal/privacy-policy).
- Photos are never uploaded, stored or sent anywhere.
- The browser remembers that the generator was unlocked (a local storage flag and the opaque sign-up id, no email or name).
- No cookies, analytics or trackers. Fonts and logos are served from this site, and a Content Security Policy blocks every other origin.
- The downloaded PNG is redrawn on a canvas, so it carries none of the original photo's metadata (EXIF, GPS location).
- The site is hosted on GitHub Pages, which keeps its own standard access logs (see GitHub's privacy statement).

Badge text is filtered in the browser: emojis and special symbols are removed, and inappropriate words or phrases (the [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) English list, CC BY 4.0, plus a few extra hate and harassment terms, in `moderation.js`) keep that field off the badge and block the download. Because it runs client-side it deters casual misuse but is not a guarantee.

The badge number is decorative. It is not a Coder license key and does not grant or prove a Homelab license.

## Run locally

```sh
./serve.sh        # http://localhost:3000
```

## Files

- `index.html` form + live preview
- `styles.css` dark theme (Coder palette)
- `app.js` canvas badge renderer + PNG export
- `moderation.js` badge text filter
- `gate.js` + `config.js` unlock overlay and where it sends sign-ups
- `homelab-logo-*.svg` Coder HomeLab logos (Coder trademarks; used with Coder's brand guidelines, https://coder.com/brand)
- `fonts/` Geist and Geist Mono (SIL Open Font License 1.1, see `fonts/LICENSE.txt`)

The Coder and Coder HomeLab names and logos are trademarks of Coder and are not covered by any code license.

## Backend (Vercel)

On Vercel the site also runs three functions in `api/`, backed by Postgres (Neon via the Vercel Storage tab):

- `POST /api/unlock` saves the unlock form (name, email, guidelines agreement, country, time) and returns a sign-up id.
- `POST /api/badge` saves the badge text on each download (name, GitHub, infrastructure, hardware, why-I-homelab choices, badge number, whether a photo was used), linked to the sign-up. The photo itself is never sent.
- `GET /admin` is a password-protected view with totals, the latest records, CSV exports and a delete-by-email form for privacy requests.

Inputs are re-validated and filtered on the server, cross-site posts are rejected, a hidden field catches bots, and sign-ups are rate-limited per email. Records older than `RETENTION_DAYS` (default 365) are deleted automatically.

Environment variables: `DATABASE_URL` (or `POSTGRES_URL`, added by the Neon integration), `ADMIN_PASSWORD` (12+ characters), optional `RETENTION_DAYS`. Tables are created automatically on first use.

The GitHub Pages copy has no backend, so it keeps everything in the browser. Set `canonicalUrl` in `config.js` to send its visitors to the Vercel site.
