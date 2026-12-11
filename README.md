# Homelab Badge Generator

Dark-mode web app: users upload a photo, fill in Name, GitHub username (optional), Infrastructure and Hardware, pick why they homelab (Control, Learning, Customization, Privacy, Mastery, Experimentation), and download a conference-style badge as a 1080x1620 PNG.

No build step or dependencies. Everything runs in the browser (photos never leave the user's machine).

## Run

```sh
./serve.sh        # serves on http://localhost:3000
```

## Files

- `index.html` form + live preview
- `styles.css` dark theme (Coder palette: Black, Cinder, Smoke, Ember, Sunset)
- `app.js` canvas badge renderer + PNG export
- `homelab-logo-*.svg` official Coder HomeLab logos (from the program logo pack)
