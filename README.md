# Coder HomeLab Badge Generator

Live: https://coderron007.github.io/homelab-badge-generator/

A dark-mode web page for the Coder HomeLab community. Upload a photo, fill in Name, GitHub username (optional), Infrastructure and Hardware, pick why you homelab (Control, Learning, Customization, Privacy, Mastery, Experimentation), and download a conference-style badge as a 1080x1620 PNG.

## Privacy

- Everything runs in your browser. Photos and form data are never uploaded, stored or sent anywhere.
- No cookies, analytics, trackers or third-party requests: fonts and logos are served from this site, and a Content Security Policy blocks any other origin.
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
- `homelab-logo-*.svg` Coder HomeLab logos (Coder trademarks; used with Coder's brand guidelines, https://coder.com/brand)
- `fonts/` Geist and Geist Mono (SIL Open Font License 1.1, see `fonts/LICENSE.txt`)

The Coder and Coder HomeLab names and logos are trademarks of Coder and are not covered by any code license.
