# tensionLog

**tensionLog** is a pocket Progressive Web App for keeping an eye on racquet-string tension by listening to the pitch of a plucked string. Strike the strings in the middle of a badminton or tennis racquet with a fingernail; tensionLog listens through the device microphone, draws a live FFT of the sound, and reports the **sustain-tone frequency** in whole hertz directly below the graph. Readings taken over time show how string tension changes — a fresh string reads higher, a string losing tension reads lower.

It is a single, dependency-free HTML file plus a manifest, service worker and icons. It installs from the browser like an app, works offline, and processes all audio on the device.

## What it does

- **Live FFT** — a 4096-point FFT of the microphone signal refreshed every 100 ms, plotted from 100 to 1500 Hz (−10 to −110 dBFS).
- **Sustain-tone readout** — the strongest tone is reported only when it is above −100 dBFS, at least the *sustain dominance* above the next-higher tone, and has held that lead for at least the *sustain time*. Both come from the **Background noise filter** option in Settings — **Strong** (15 dB / 200 ms), **Medium** (15 dB / 100 ms, default) or **Weak** (10 dB / 50 ms). This rejects knocks, taps and transient noise. The last reading stays visible (dimmed) after the tone fades, until a new reading or **Stop mic**.
- **Highlight** — while a sustain tone is detected it is highlighted in yellow: a translucent yellow band across the plot around the tone, with the trace segment redrawn in yellow.
- **Racquets and history** — up to twenty named racquets (defaults `Racquet #1`…, renamable) chosen from the Racquet selector; the **Racquets** section at the bottom of the main screen lists them with **Rename** / **Delete** and **Add racquet** (the same dialog also opens from `Add racquet…` in the selector and from the History sheet). **Save** stores the displayed reading for the active racquet (a held value can be saved too; disabled until the readout changes afterwards); with no racquets yet, Save is still enabled and opens the Add racquet dialog. Every racquet starts with a default anchor of **1000 Hz = 24 lb**, so tension estimates (square law, T = T0·(f/f0)²) work straight away. The first saved measurement still asks for the string tension (5–100 lb or the `kg` equivalent) and overwrites the anchor with that reading's frequency and the entered tension; later readings use the anchor with no prompt. The **History** sheet charts the current string job (Hz, lb or kg — the choice is remembered app-wide) and lists up to 500 measurements per racquet with per-row delete and **Re-anchor tension**, which opens the racquet's single anchor for editing (frequency in Hz and tension in the current unit — stored measurements keep their values, later saves use the edited anchor). There is no New string job action. **Export CSV** shares the active racquet's history as a CSV file (`Date,Time,Frequency (Hz),Tension (lb),Tension (kg)`) through the phone's share sheet, with a download fallback. History lives in IndexedDB on the device and the app asks the browser for persistent storage.
- **Settings** (gear icon, top right) — **How to use**, the **Tension** unit (`lb` / `kg`), the **Background noise filter** (Strong / Medium / Weak, Medium default) and a muted footer line with the app version and the deploy date (`Version 0.53 · 29 Dec 2026`). Settings and preferences are stored in `localStorage` and applied immediately.
- **Installable and offline** — web app manifest, icons, and a service worker that precaches the shell and serves it cache-first.
- **Private** — audio is analysed in the page; nothing is recorded, stored or transmitted, and there are no network requests once the shell is cached.

## Using it

1. Serve the folder over HTTPS or from `localhost` (the microphone and service worker need a secure context). For example:
   ```bash
   python3 -m http.server 8081 --bind 127.0.0.1
   ```
   then open `http://localhost:8081`.
2. Tap **Start mic** and allow microphone access.
3. Pick or add a **Racquet** (the Racquets section is at the bottom of the main screen), then strike the strings in the centre of the racquet. The sustain-tone frequency appears below the graph; repeat the strike to see that the frequency is repeatable.
4. Tap **Save** to record a reading (the first save asks for the string tension). Open **History** to chart the trend.
5. Tap **Stop mic** when finished.

On a phone, install it from the browser's own menu (Install app in Chromium browsers; Share → Add to Home Screen in Safari).

## Repository contents

| Path | What it is |
| --- | --- |
| `index.html` | The whole app — markup, styles and JavaScript in one file, no dependencies. |
| `manifest.webmanifest` | PWA manifest: name, description, icons, colours, standalone display, relative `start_url`/`scope`. |
| `sw.js` | Service worker: precaches the app shell (cache `tensionlog-v11`) and serves it cache-first for offline use. |
| `favicon.png` | Browser tab icon (32 px). |
| `icons/` | App icons: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`. |
| `screenshots/` | Reference captures of the app states: `screen-idle.png`, `screen-ringing.png`, `screen-listening.png`, `screen-lastping.png`, `screen-settings.png`, `screen-history.png`. |
| `make_icons.py` | Development-only script that generates the icons with Pillow (not needed to run or deploy the app). |
| `SPEC.md` | Functional specification and test plan: goals, functional spec, acceptance criteria, automated and manual tests, verification record. |
| `LICENSE` | MIT License. |
| `README.md` | This file. |

## Deploying

Any static HTTPS host works, because every asset path is relative and the app sits at the repository root.

- **GitHub Pages** — if Pages is enabled for this repository (`Settings → Pages → Deploy from branch: main / root`), the app is served at `https://icewireca.github.io/tensionLog/`.
- **Netlify Drop** — drag the unzipped `tensionlog` folder onto <https://app.netlify.com/drop>.

When the app files change, bump `CACHE` in `sw.js` (`tensionlog-vN`) so installed copies pick up the new version. On the Icewire host, `deploy.sh` does this and stamps the deployment date (`DEPLOY_DATE` in `index.html`, shown in Settings after the fixed app version `0.53`); it does not change the version number.

## Settings storage

| `localStorage` key | Default | Meaning |
| --- | --- | --- |
| `tensionlog.noiseFilter` | `medium` | Background noise filter: `strong` (15 dB / 200 ms), `medium` (15 dB / 100 ms), `weak` (10 dB / 50 ms). |
| `tensionlog.tensionUnit` | `lb` | Tension entry/display unit (`lb` or `kg`). |
| `tensionlog.activeRacquet` | first racquet | Id of the active racquet. |
| `tensionlog.chartUnit` | the tension unit | History chart unit (`Hz`, `lb` or `kg`), app-wide. |

Racquets, string jobs and measurements are stored in the IndexedDB database `tensionlog-history` on the device.
