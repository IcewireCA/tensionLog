# tensionLog

**tensionLog** is a free, installable web app for tracking racquet-string tension over time from the pitch of the string bed. Tap **Start mic**, ping the strings, and tensionLog reads the sustain frequency, converts it to a tension change relative to the racquet's reference stringing, and keeps a history you can chart and export.

![tensionLog main screen](screenshots/screen-idle.png)

## Why tensionLog was made

Most racquet string tension apps try to tell you the **actual** tension in a string bed by measuring its sustain frequency and adjusting for the string type, racquet model, head size, string pattern and other details. The trouble is that the sustain frequency depends heavily on all of those other parameters too, so the absolute tension those apps report is often quite inaccurate.

tensionLog takes a different approach: **it does not try to estimate your absolute tension from a formula.** When a racquet comes off the stringing machine, you already know what tension it was strung at. tensionLog asks you for that number once, when you first save a measurement for the racquet, and uses it as the reference point. From then on the app tracks the **change** in tension as the strings stretch and lose pitch.

That change can be measured reliably from the sustain frequency, because the frequency of a vibrating string is proportional to the square root of the string's tension (equivalently, tension is proportional to the square of the frequency):

```
T = T₀ × (f / f₀)²
```

where `T₀` is the tension you entered and `f₀` is the frequency measured at that stringing, and `f` is a later reading. The absolute tension figure is only as good as the number you started with, but the change from that reference — what a player actually wants to watch — is consistent and repeatable.

## What it does

- **Measures the sustain frequency** of the strings with the phone microphone: a live FFT spectrum with the ringing tone highlighted in yellow, tuned for racquet-string frequencies (100–1500 Hz).
- **Tracks multiple racquets** — up to 20, with editable names (defaulting to `Racquet #1`, `Racquet #2`, …). Each racquet has its own reference (anchor) frequency and tension, and up to 500 stored measurements.
- **Stores a history** of every saved measurement for each racquet, shown as a trend chart and a list in Hz, lb or kg.
- **Exports history as a CSV file** — one row per measurement with date, time, frequency (Hz), tension (lb) and tension (kg). On the phone you can share the file through the share sheet or download it.
- **Re-anchors in place** — if you know a new reference tension, edit the racquet's anchor (frequency and tension) and the list, chart and CSV recalculate against it.
- **Background noise filter** with three levels (Strong / Medium / Weak) so the tone detection keeps working in a noisy room without falsely latching onto background sound.
- **Works offline** once loaded, and keeps all data on the device.

| Listening | History | Settings |
| --- | --- | --- |
| ![listening](screenshots/screen-listening.png) | ![history](screenshots/screen-history.png) | ![settings](screenshots/screen-settings.png) |

## Free, and installs to your phone's home screen

tensionLog is free to use — no account, no sign-up, no ads. It is a **progressive web app (PWA)**, so you can install it like a native app and launch it from your home screen:

- **iPhone / iPad (Safari):** open <https://tensionlog.icewire.ca/> → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** open <https://tensionlog.icewire.ca/> → menu **⋮** → **Install app** / **Add to Home screen**.

Installed, it opens full screen, works offline, and asks before updating: when a new version has been deployed, the next time you open the app a bar at the top offers **Yes** / **No** — **Yes** updates and reloads, **No** keeps the current version until you next open the app. Everything — racquets, anchors and measurements — is stored only on your device (browser storage); nothing is sent anywhere.

## How to use it

1. Open the app (or tap its icon on your home screen).
2. Optionally pick or add a racquet in the **Racquets** section at the bottom of the main screen.
3. Tap **Start mic**, then pluck or strike the strings in the centre of the racquet. The sustain tone is highlighted in the FFT and its frequency is shown in Hz.
4. Tap **Save**. On the first save for a racquet, enter the estimated stringing tension — this becomes the racquet's anchor. tensionLog shows the saved frequency and the calculated tension.
5. Tap **History** to see the trend chart and list, to change the display unit (Hz / lb / kg), to re-anchor, or to **Export CSV**.

The tension to display is always calculated from each measurement's frequency and the racquet's current anchor, so changing the anchor updates the chart, list and export together.

## Repository contents

This repository holds the entire app — it is a static site with no build step, no framework and no dependencies, plus its design specification.

| Path | Description |
| --- | --- |
| `index.html` | The whole application in one file: markup, styles, the microphone capture, FFT and sustain-tone detection, tension maths, racquet/history storage (IndexedDB + localStorage), chart, CSV export and dialogs. |
| `sw.js` | Service worker: precaches the app shell so it loads and runs offline, and serves only the approved shell generation until the user accepts an update (`tensionlog-shell` → `approvedCache`). |
| `manifest.webmanifest` | PWA manifest: app name, icons, theme colours, standalone display. |
| `icons/` | App icons: 192 px, 512 px, a maskable 512 px icon, and the Apple touch icon. |
| `favicon.png` | Browser tab icon. |
| `screenshots/` | Screenshots of the app used in this README and in `SPEC.md`. |
| `SPEC.md` | The full specification for the app: purpose, functional requirements, UI/UX description, data model, algorithms, acceptance tests and manual test checklist, verification record, and UI figures. |
| `make_icons.py` | Small helper script that generates the icons. Not part of the deployed app. |
| `LICENSE` | MIT licence. |

### About `SPEC.md`

`SPEC.md` is the single source of truth for how tensionLog is meant to behave. It is kept up to date with the code on every change and covers:

- what the app does and why, and the screen-by-screen design;
- numbered functional requirements (FFT and detection, calibration/anchor maths, racquets, history, export, settings, storage and offline behaviour);
- the data stored in `localStorage` and IndexedDB;
- acceptance tests (AT) with the results of the in-container checks, and a manual on-device test checklist (MT);
- a verification record of what was checked on the live site, with dates and build markers.

It is long because it includes the UI figures inline; the requirements sections at the top are the best place to start.

## Deployment

- **Live:** <https://tensionlog.icewire.ca/>

Deploying is a static file copy to nginx (see `SPEC.md` §6): the app version is a manual release gate (`APP_VERSION` in `index.html` and `BUILD_VERSION` in `sw.js`, kept equal and checked by `deploy.sh`; bump both by hand when an update should reach users), `DEPLOY_DATE` in `index.html` is stamped with the deployment date and shown in Settings, and the service-worker cache name in `sw.js` is bumped so installed copies stage the new shell and offer it with the **Yes** / **No** bar at the top of the main screen on the next launch — only if the version number increased; a deploy with the same version never updates installed copies.

## Licence

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 IcewireCA.
