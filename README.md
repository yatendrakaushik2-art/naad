# Naad

A quiet tone generator and ambient sound mixer for study sessions. One page, no accounts, no tracking, works offline after the first visit.

Live app: https://yatendrakaushik2-art.github.io/naad/

## What it does

**Tone**
- Any frequency from 1 to 20000 Hz (tap the number and type, or use the slider)
- Solfeggio presets, 432 Hz and 136.1 Hz
- Binaural beats: delta, theta, alpha, beta, gamma (headphones needed)
- Pure (sine) or warm (triangle) tone
- Save your own favourites

**Ambience**
- Sixteen sounds: Rain, Thunderstorm, River, Ocean waves, Waterfall, Wind, Early morning, Late night, Jungle, Cafe, Fireplace, Fan, Train, Brown noise, Pink noise, White noise
- Tap several to mix them. One level slider for the mix
- Ambience has its own Play and Pause. It plays with no tone running, and the tone plays with no ambience

**Timer**
- Sleep timer (15 to 90 minutes) that stops both the tone and the ambience

## Files

```
index.html            The app: markup, styles and script
sounds.js             The ambient sound engine. The same file is used by the Dhyan timer app
sw.js                 Service worker: network first, saved copy when offline
manifest.webmanifest  Install details
icon.svg, icon-*.png  Icons
CHANGELOG.md          Release history
```

## How the sound is made

Nothing is recorded. Everything is synthesised in the browser with the Web Audio API, so the app stays tiny and works offline.

- The **tone** is two oscillators, one per ear. In binaural mode they are tuned slightly apart. A small loudness curve (`earComp`) lifts low tones and softens high ones so the volume feels even.
- The **ambience** comes from `sounds.js`. Steady parts are looping white, pink and brown noise shaped by filters and slow oscillators. Events such as raindrops, thunder, birds and crickets are short notes scheduled a second ahead on the audio clock. The header of `sounds.js` documents its API and how to add a sound.
- Tone and ambience meet at a limiter that only acts if the mix would clip.
- A silent looping audio element keeps sound playing with the screen off and gives lock-screen controls.

In `index.html`, `playing` means the tone is on and `ambOn` means the ambience is on. They are independent. The audio engine is suspended only when both are off.

## Changing things

- Tone presets and timer lengths are the short lists at the top of the script in `index.html` (`SOLF`, `WAVES`, `TIMERS`).
- Ambient sounds live in `sounds.js` (`SCENES`, `BUILD`, `TRIM`).
- `sounds.js` is shared with the [Dhyan](https://github.com/yatendrakaushik2-art/Dhyan) repository by copying. After changing it, copy it there too.
- After adding or renaming a file, add it to the list in `sw.js` and bump `CACHE`.

Edit, commit, and the live page updates in about a minute.

## Notes

- The solfeggio labels are traditional names, not medical claims.
- The ambient sounds are synthesised, not field recordings. They are meant for masking noise. The cafe is the least realistic.
- Keep the volume low enough to talk over.
