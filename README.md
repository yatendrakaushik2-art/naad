# Naad

A quiet tone generator for study sessions.

**Live:** https://yatendrakaushik2-art.github.io/naad/

Naad (Sanskrit for "sound") plays a pure tone, a binaural beat, background noise, or a mix of them, for as long as you study. It is one page, with no accounts, no ads and no tracking, and it works offline after the first visit.

## Features

| Area | What it does |
|---|---|
| Any frequency | 1 to 20000 Hz. Tap the number and type, use the slider (20 to 2000 Hz), or step by 1 Hz |
| Tone presets | 136.1 Hz, 432 Hz and the solfeggio set from 174 to 963 Hz |
| Binaural beats | Delta, theta, alpha, low beta, beta and gamma, or any beat from 0.5 to 40 Hz |
| Background noise | Brown, pink or white, with its own level |
| Sleep timer | 15 to 90 minutes, ending in a gentle 4 second fade |
| Favourites | Save any tone or beat and recall it with one tap |
| Screen off | Keeps playing with the phone locked, with play and pause on the lock screen |
| Offline | Installs as an app and runs with no connection |

## Using it

1. Open the link and press Play.
2. For binaural beats, wear headphones. Each ear receives a slightly different tone and the beat is the difference between them. On a speaker the effect is lost.
3. Keep the volume low. A steady tone is tiring at high levels.

To install on Android: open the link in Chrome, then menu > "Add to Home screen".

## Sound quality

The sound is generated live by the Web Audio API, not played from files, so any frequency is exact.

- Changes glide instead of jumping, so there are no clicks.
- Loudness is evened out across the range, because the ear hears low and high pitches less well.
- A limiter stops tone and noise from distorting when both are loud.
- The noise loop is 20 seconds with a crossfaded seam.

Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech

Plain HTML, CSS and JavaScript in a single file. No framework, no bundler, no dependencies, no outside requests. Hosted on GitHub Pages from the `main` branch.

## Repository layout

```
index.html              the whole app
sw.js                   service worker (offline fallback)
manifest.webmanifest    install metadata
icon.svg, icon-192.png, icon-512.png
docs/ARCHITECTURE.md    how it is built and why
CHANGELOG.md            history
```

## Run locally

```bash
git clone https://github.com/yatendrakaushik2-art/naad
cd naad
python3 -m http.server 8000     # open http://localhost:8000
```

Browsers allow sound only after a tap, so audio starts on the first Play.

## Making changes

Everything is in `index.html`. The presets are four short lists at the top of the script:

| List | Controls |
|---|---|
| `SOLF` | Tone presets: `[frequency, label]` |
| `WAVES` | Binaural presets: `[beat Hz, name, description]` |
| `NOISES` | Background noise types |
| `TIMERS` | Sleep timer lengths in minutes |

Edit, commit to `main`, and the live page updates in about a minute.

## Deploy

GitHub Pages serves the repository root. Every push to `main` is a release. The service worker is network first, so an update shows on the next open with a connection.

## A note on the labels

The solfeggio names and brainwave descriptions are traditional labels, not medical claims. Naad is a study aid, not a treatment.

## Licence

No licence file yet, so all rights are reserved by default. Copyright Dr. Yatendra Kaushik.
