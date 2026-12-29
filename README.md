# tensionLog

**tensionLog** is a pocket Progressive Web App for keeping an eye on racquet-string tension by listening to the pitch of a plucked string. Strike the strings in the middle of a badminton or tennis racquet with a fingernail; tensionLog listens through the device microphone, draws a live FFT of the sound, and reports the **sustain-tone frequency** in whole hertz directly below the graph. Readings taken over time show how string tension changes — a fresh string reads higher, a string losing tension reads lower.

It is a single, dependency-free HTML file plus a manifest, service worker and icons. It installs from the browser like an app, works offline, and processes all audio on the device.

## What it does

- **Live FFT** — a 4096-point FFT of the microphone signal refreshed every 100 ms, plotted from 100 to 1500 Hz (−10 to −110 dBFS).
- **Sustain-tone readout** — the strongest tone is reported only when it is above −100 dBFS, at least the *sustain dominance* (default **20 dB**) above the next-higher tone, and has held that lead for at least the *sustain time* (default **200 ms**). This rejects knocks, taps and transient noise. The last reading stays visible (dimmed) after the tone fades, until a new reading or **Stop mic**.
- **Highlight** — while a sustain tone is detected it is marked on the trace with a dot, a dashed guide at its frequency, and a brighter segment of the spectrum line.
- **Racquets and history** — up to four named racquets (defaults `Racquet #1`…, renamable) chosen from the Racquet selector. **Save** stores the displayed reading for the active racquet (stopped value can be saved too; disabled until the readout changes afterwards). The first saved measurement of a **string job** asks for the string tension (5–100 lb or the `kg` equivalent); later readings show a tension estimate using the square law, T = T0·(f/f0)². The **History** sheet charts the current string job (Hz, lb or kg — the choice is remembered app-wide) and lists up to 100 measurements per racquet with per-row delete, **Re-anchor tension** and **New string job**. History lives in IndexedDB on the device and the app asks the browser for persistent storage.
- **Settings** (gear icon, top right) — **How to use**, the two detection settings, the **Tension** unit (`lb` / `kg`) and the **Racquets** list (add, rename, delete):
  - **Sustain dominance** (dB, default 20, range 0–60) — how far the dominant tone must sit above the next-higher tone.
  - **Sustain time** (ms, default 200, range 0–5000) — how long that lead must hold before the readout updates.
  Settings and preferences are stored in `localStorage` and applied immediately.
- **Installable and offline** — web app manifest, icons, and a service worker that precaches the shell and serves it cache-first.
- **Private** — audio is analysed in the page; nothing is recorded, stored or transmitted, and there are no network requests once the shell is cached.

## Using it

1. Serve the folder over HTTPS or from `localhost` (the microphone and service worker need a secure context). For example:
   ```bash
   python3 -m http.server 8081 --bind 127.0.0.1
   ```
   then open `http://localhost:8081`.
2. Tap **Start mic** and allow microphone access.
3. Pick or add a **Racquet**, then strike the strings in the middle of the racquet, in the centre of the strings. The sustain-tone frequency appears below the graph; repeat the strike to see that the frequency is repeatable.
4. Tap **Save** to record a reading (the first save asks for the string tension). Open **History** to chart the trend.
5. Tap **Stop mic** when finished.

On a phone, install it from the browser's own menu (Install app in Chromium browsers; Share → Add to Home Screen in Safari).

## Repository contents

| Path | What it is |
| --- | --- |
| `index.html` | The whole app — markup, styles and JavaScript in one file, no dependencies. |
| `manifest.webmanifest` | PWA manifest: name, description, icons, colours, standalone display, relative `start_url`/`scope`. |
| `sw.js` | Service worker: precaches the app shell (cache `tensionlog-v3`) and serves it cache-first for offline use. |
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

When the app files change, bump `CACHE` in `sw.js` (`tensionlog-vN`) so installed copies pick up the new version.

## Settings storage

| `localStorage` key | Default | Meaning |
| --- | --- | --- |
| `tensionlog.sustainDominance` | `20` | Sustain dominance in dB (0–60). |
| `tensionlog.sustainTime` | `200` | Sustain time in ms (0–5000). |
| `tensionlog.tensionUnit` | `lb` | Tension entry/display unit (`lb` or `kg`). |
| `tensionlog.activeRacquet` | first racquet | Id of the active racquet. |
| `tensionlog.chartUnit` | the tension unit | History chart unit (`Hz`, `lb` or `kg`), app-wide. |

Racquets, string jobs and measurements are stored in the IndexedDB database `tensionlog-history` on the device.
