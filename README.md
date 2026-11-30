# Advent calendars

Static HTML/CSS/JavaScript site. Serve the repository over HTTP(S); service workers
do not run when opening HTML through `file://`.

## Development

The repository includes a local Node.js runtime in `.tools`, but that folder is
ignored by Git. In PowerShell, from the project root, add it to `PATH` once per
terminal session:

```powershell
$nodeDir = Join-Path (Get-Location) ".tools\node-v22.23.5-win-x64"
$env:Path = "$nodeDir;$env:Path"
```

Then run `npm start` to serve the site at `http://localhost:4173/`, or run
`npm run check` to validate JavaScript, manifest and offline assets before the
test suite. `npm run test:browser` runs real Chromium smoke tests using the
installed Edge/Chrome executable. If `.tools\node-v22.23.5-win-x64` is missing,
install Node.js 22 LTS and reopen the terminal.

## Progress and dates

[app-config.js](app-config.js) defines the fixed 2026 season. Cache releases are
generated automatically from file contents. [calendar-state.js](calendar-state.js) contains progress, available days, labels and
preview selection. PAYOT uses December **2026**, with each day opening at **06:00
in the visitor's local time**. `calendar-controller.js` shares storage refreshes
and next-opening timers between the calendar pages.
Hello Kitty follows the same daily December schedule as PAYOT. Kinder Mix has 31
days: 24 sweet gifts and 7 QR games, also opening daily at 06:00.

PAYOT starts with no opened gifts for a new browser. Opening dates apply to each
day; an already opened gift can always be viewed again. Progress is local to the
browser and is not an account sync.

## Images and offline support

All artwork uses WebP. The only PNG is the 180×180 Apple touch icon for iOS.
Unused Kinder source photographs, QR crops and obsolete conversion scripts have
been removed; originals remain recoverable from Git history. The optimizer targets
768 px for gift/product photos and 1080 px for artwork when this reduces file size.
It preserves transparency, proportions, small native QR images and already
optimized files.

Gift descriptions and image mappings live in [calendar-data.js](calendar-data.js).
Nunito fonts and their license are local in [fonts/](fonts/); there are no runtime
Google Fonts requests. Page loaders stop waiting after five seconds.

After changing content, styles, scripts or images, prepare the release before
committing and publishing:

```sh
npm run prepare:release
npm run check
npm run test:browser
```

If replacing images, run `npm run optimize:images` first; it also prepares the
release. The generated [offline-assets.js](offline-assets.js) belongs in Git.
Validation fails if its file hashes are outdated. No manual version bump is needed.

A successful initial service-worker installation downloads the entire site:
all calendars, gift images, local fonts, styles, scripts and snow. Later visits
read directly from Cache Storage without waiting for the network. A new release
downloads only changed files, then replaces the old resource cache; localStorage
progress is preserved. Updates are checked on opening and returning to the app.
Keep HTTP cache headers for the worker and its imported manifests set to
`Cache-Control: no-cache`; do not give them a permanent immutable HTTP cache.

Persistent storage is requested after the first interaction when supported.
Browser/OS storage cleanup can still remove cached files; the next online visit
downloads them again. Use HTTPS for a deployed PWA.

PAYOT's preview includes an open/view action; locked days show their opening date.
Gift cards show available/opened/locked states. Both calendar layouts keep a 360px
board on a 360px screen. `modal-dialog.js` handles focus trapping, Escape/backdrop
closing, returning focus to the trigger, and preserving background `inert` state.

## Checks

Run `npm test` for date boundaries, saved progress and page integration,
resource timeouts, and offline/service-worker behavior. Run `npm run test:browser`
for real browser checks of all three calendars. These tests use Node's built-in
test runner and simulated DOM/cache APIs; browser visual checks are separate.
