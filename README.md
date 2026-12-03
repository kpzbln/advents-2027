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

Server deployment must install the test dependencies before `npm run check`:

```sh
npm ci --include=dev --include=optional --no-audit --no-fund
npm run check
```

The image optimizer tests require `sharp`, which is a dev dependency. These
dependencies stay in the source checkout; only public site files are deployed.
The server does not need to optimize the already prepared images again.

## Secret entrance

The home URL opens a neutral secret screen, named **А** in the tab and PWA.
Entering `advents2027` reveals a welcome letter; its button opens
[calendars.html](calendars.html). Completing the welcome is remembered in
localStorage (`advents-entrance-v1`), separately from calendar progress.
Later visits go straight to the calendars. Direct calendar URLs also pass through
this entrance until it is completed. This is a local surprise screen for the
personal static site, not server authentication.

If localStorage writes fail, the entrance uses sessionStorage instead. The letter
explains that the entrance and new progress are limited to the current tab.
Reloads and navigation within that tab still work. If both stores reject writes,
the entrance shows a retryable error instead of redirecting back to the password.

To preview the entrance again on the current browser without resetting progress,
run `localStorage.removeItem("advents-entrance-v1")` and
`sessionStorage.removeItem("advents-entrance-v1")` in its developer console,
then open the home URL. Its copy is in [index.html](index.html), its styles in
[entrance.css](entrance.css).

## Short celebrations

[advent-effects.js](advent-effects.js) and [advent-effects.css](advent-effects.css)
provide one-off unpacking, count/card reveals, available-gift highlights and
Kinder sparkles/QR glow. Progress saves as soon as opening is confirmed, before
the animation; closing the dialog cannot lose it. Completing a calendar shows a
brief snow/heart celebration after its last gift dialog closes. Reopening gifts
does not repeat it. Reduced-motion mode skips unpacking/particles and keeps the
completion message. The welcome transition preloads the home artwork before
navigation and uses native page transitions where supported.

## Progress and dates

[app-config.js](app-config.js) defines the fixed 2026 season. Cache releases are
generated automatically from file contents. [calendar-state.js](calendar-state.js) contains progress, available days, labels and
preview selection. PAYOT uses December **2026**, with each day opening at **06:00
in the visitor's local time**. `calendar-controller.js` shares storage refreshes
and timers between the calendar pages. Dates and relative labels refresh at local
midnight as well as at the next 06:00 opening. Old `index.html#calendar/<id>` links
redirect to the corresponding standalone calendar; the home page has no embedded
calendar or separate progress-writing logic.
Hello Kitty follows the same daily December schedule as PAYOT. Kinder Mix has 31
days: 24 sweet gifts and 7 QR games, also opening daily at 06:00.

PAYOT starts with no opened gifts for a new browser. Opening dates apply to each
day; an already opened gift can always be viewed again. Progress is local to the
browser and is not an account sync.
When persistent writes fail, progress falls back to sessionStorage using the same
keys. A successful later persistent save clears that temporary copy. Closing the
tab can lose temporary progress; this fallback is not a permanent backup.

## Images and offline support

All artwork uses WebP. The only PNG is the 180×180 Apple touch icon for iOS.
To replace an image, put a PNG/JPEG beside its existing WebP with the same base
name, then run `npm run optimize:images`. New images with new names must be
referenced by their resulting `.webp` path in the page or data file.

The optimizer converts PNG/JPEG to WebP, targeting a maximum of 768 px for
gift/product photos and 1080 px for other artwork. It preserves transparency,
proportions and EXIF orientation. QR codes convert losslessly at their native
resolution. Already optimized WebP files are not recompressed. The Apple touch
icon is generated as a 180×180 PNG from its latest PNG/WebP source.

Before replacing or removing any file, the optimizer saves its original and any
previous WebP in `.tools/image-originals/run-*/`, preserving image folder paths.
Unreferenced `old-*`, `old_*` and `orig_*` image copies are archived there too.
This local backup directory is ignored by Git and excluded from the deployed
site/cache. Keep it if you want to restore the full-resolution source later.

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
A ready update waits while a gift dialog or page loader is open, or the page is
hidden. Closing the dialog/finishing loading lets it activate and reload safely.
If another tab activates an update, a busy page also defers its reload. The first
upgrade from the previous worker may require closing all old app windows once;
later upgrades use this automatic activation handshake.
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
