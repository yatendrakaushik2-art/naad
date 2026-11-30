# Changelog

## 2.0.0 (2026-11-30)

### Added
- Ambience section with sixteen synthesised sounds that can be mixed: Rain, Thunderstorm, River, Ocean waves, Waterfall, Wind, Early morning, Late night, Jungle, Cafe, Fireplace, Fan, Train, Brown noise, Pink noise, White noise.
- Ambience plays on its own, with its own Play and Pause. It no longer needs the tone to be playing.
- `sounds.js`, the sound engine shared with the Dhyan timer app.

### Changed
- The old Background row (Off, Brown, Pink, White) is replaced by the Ambience section. A saved Brown, Pink or White choice carries over.
- The sleep timer stops the ambience as well as the tone.
- Service worker caches `sounds.js`. Cache name is now `naad-v2`.

## 1.0.0 (2026-11-29)
- Tone generator: any frequency, solfeggio presets, binaural beats, background noise, sleep timer, favourites.
