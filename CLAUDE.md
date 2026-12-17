# 月底了⋯我要吃飯 — notes for editing this repo

- **Edit only files under `src/`.** The files at the repo root (`index.html`, `admin/index.html`, `fb.js`, `firebase-config.js`, `version.json`) are build output: minified and obfuscated so visitors can't easily read or copy the game.
- After changing `src/`, run `npm install` (first time) and `npm run build`, then commit both `src/` and the rebuilt root files. CI (`.github/workflows/build-check.yml`) fails if they don't match.
- Version bump: change `APPVER` in `src/index.html` and `src/version.json` together, then build.
- The obfuscator keeps global names (`renameGlobals: false`) because the admin test area reads `window.ADMT` from the game iframe. Keep anything the admin page or other windows call on `window.*`.
- `firebase.json` / `.firebaserc` deploy the root to Firebase Hosting (project `shinshiang-70e87`). `eat網站/database.rules.json` is the Realtime Database rules file (not deployed by the hosting workflow).
