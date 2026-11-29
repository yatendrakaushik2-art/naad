# Architecture

## Shape

A static, single-page progressive web app. Markup, styles and logic are all in `index.html`. No server, no build step, no framework, no dependency, and no third-party request of any kind: fonts are system fonts and all sound is synthesised in the browser.

| File | Role |
|---|---|
| `index.html` | The whole app: controls, audio engine, ring animation |
| `sw.js` | Service worker: offline fallback |
| `manifest.webmanifest`, `icon.svg`, `icon-*.png` | Install metadata |

## State

One object, `S`, saved as JSON under the `localStorage` key `naad` on every UI update.

| Field | Meaning | Default |
|---|---|---|
| `freq` | Tone frequency in Hz, 1 to 20000 | 528 |
| `mode` | `tone` or `bin` (binaural) | `tone` |
| `beat` | Binaural beat rate in Hz, 0.5 to 40 | 10 |
| `wave` | Oscillator waveform | `sine` |
| `vol`, `nvol` | Tone and background noise level, 0 to 1 | 0.5, 0.4 |
| `noise` | `off`, `brown`, `pink`, `white` | `off` |
| `timer` | Sleep timer in minutes, 0 is off | 0 |
| `tab` | Open preset tab | `solf` |
| `favs` | Saved favourites `{f, m, b}` | `[]` |

Saved values are merged over the defaults at load, so adding a field needs no migration.

## Preset data

Four constant lists at the top of the script drive the whole UI. Editing a list is all that is needed to change the presets.

- `SOLF`: `[frequency, label]` tone presets
- `WAVES`: `[beatHz, name, description]` binaural presets
- `NOISES`, `TIMERS`: background noise types and timer lengths
- `FMIN`, `FMAX` (20 to 2000 Hz): slider range. `CARRIER` (200 Hz): tone used for a binaural preset when the current frequency is outside 100 to 500 Hz.

## Audio graph

Built once, on the first Play, in `initAudio()`.

```
oscL ─┐
      ├─ ChannelMerger(2) ─ toneGain ─┐
oscR ─┘                               ├─ master ─ limiter ─ output
noise buffer (loop) ─ fade gain ─ noiseGain ─┘
```

- **Two oscillators, hard left and right.** In tone mode both run at `freq`. In binaural mode the left runs at `freq - beat/2` and the right at `freq + beat/2`; the brain hears the difference as the beat, which is why headphones are required.
- **Click-free changes.** Every frequency and gain change uses `setTargetAtTime`, so values glide instead of jumping. Play and stop fade the master gain.
- **Volume curve.** The slider value is squared, which matches how loudness is perceived.
- **Loudness compensation (`earComp`).** Hearing is weak at low pitch and sharpest around 2 to 5 kHz, so gain is lifted below 200 Hz (up to 1.5x) and reduced above 1 kHz (down to 0.25x). A sweep across the range then feels even.
- **Limiter.** A `DynamicsCompressor` at -2 dB with a 20:1 ratio. It only acts if tone and noise together would clip.
- **Noise.** A 20 second stereo buffer generated per type: white (uniform random), pink (Paul Kellet's filter), brown (leaky integrator). The last half second is crossfaded into the start, so the loop has no seam. Switching type fades the old source out before stopping it.
- **Latency hint `playback`.** Larger buffers, which prevents crackle on phones and Bluetooth.

## Playing with the screen off

Browsers suspend silent or backgrounded pages. Three things keep the tone running:

1. A silent 10 second WAV, built in memory by `makeSilentAudio()`, loops in an `<audio>` element while playing. The browser then treats the page as media playback.
2. The Media Session API publishes the current frequency as the track title and wires the lock-screen play and pause buttons to `start()` and `stop()`.
3. On `visibilitychange`, a suspended `AudioContext` is resumed.

On iOS, `navigator.audioSession.type = 'playback'` lets sound continue with the silent switch on.

## Timer

`armTimer()` stores an end timestamp and checks it every 500 ms. At the end it calls `stop(4)`, a 4 second fade out. The check compares against the clock, so it stays accurate when the page is throttled.

## Visuals

One canvas draws five expanding rings. Ring speed follows the beat rate in binaural mode. The accent colour is derived from the frequency on a log scale (`hue()`), from blue at the low end towards magenta at the top. Animation runs only while playing and is disabled under `prefers-reduced-motion`.

## Offline (sw.js)

- Cache name `naad-v1`; the app files are cached on install.
- Every GET is network first, with the response copied into the cache, and falls back to the cached copy when offline. A deployed change shows on the next open with a connection.
- The worker does not delete old caches. If the cache name is ever changed, add cleanup in the `activate` handler.

## Known limits

- Settings and favourites live in one browser on one device. There is no export.
- Phone speakers cannot reproduce very low frequencies; below roughly 100 Hz use headphones.
- Binaural beats need stereo headphones. On a single speaker both channels mix and the effect is lost.
