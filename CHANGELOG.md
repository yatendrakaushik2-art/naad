# Changelog

## 5.2.0 (2026-12-01)

The Gayatri is rearranged. The plain guide tone is gone. A choir sings the mantra in a hall, and the meaning of each line shows as it is sung. Nothing else on the screen changed.

### Added
- `gayatri.js`: the whole Gayatri in one file (score, voices, tanpura, bowl, hall). It needs nothing from `sounds.js`, so it can be copied into Dhyan as it is.
- A choir. Three men's voices chant on Sa (C sharp, 138.59 Hz) and three women's voices follow an octave above, softer and further away. Each voice has a little breath in it. They sing the same three Vedic accents as before: anudatta at 8/9 of Sa, udatta on Sa, svarita at 16/15 of Sa.
- Vowels. The voices shape the vowel of every syllable, close into a hum at the end of Om and of वरेण्यं, and dip at each consonant. Om is sung as a, o, m and held for five beats.
- A hall: one long warm reverb shared by every layer. It rings for about four seconds in the low and middle and under two at the top.
- A soft singing bowl on Sa as each mantra begins.
- A halo: five quiet overtones of Sa that rise in the breath between two mantras and step back when the voices return.
- The meaning of each line, shown under the mantra while that line is sung, with the mantra count under it.
- `tools/render-gayatri.js`: renders the Gayatri to a WAV file through headless Chrome, whole or one layer at a time, so the mix can be measured.

### Changed
- The Gayatri's tanpura is now made in `gayatri.js`: the same four strings, each a little left or right, with a softer pluck, a tone that opens just after the pluck, and a longer ring.
- The mantra is a little slower: half a second to a short syllable (was 0.46), one second between lines, three between mantras. One mantra takes 26.75 seconds.
- Each line has its own weight. The second line is sung fullest and the third turns inward.
- Syllables on Sa go to the hall at full level and the two accents at a seventh, so the echo after each line is the home note.
- After a stop the hall rings out. The page waits 5 seconds before it lets the phone sleep, so the echo is never cut.
- The Gayatri card reads "Choir · tanpura · bowl".
- Service worker shell cache is `naad-v13` and now holds `gayatri.js`.

### Removed
- The single guide tone (`createGuide()` in `index.html`) and its caption "Recite with the tone". See `REMOVED.md`.

### Checked
Rendered offline in headless Chrome at 48 kHz and measured.
- Loudness is -19.7 LUFS. 5.1.0 was -19.1, so the phone volume does not need to move.
- The men's second harmonic sits at 246 Hz on the low accent, 277 Hz on Sa and 296 Hz on the high accent, as the score asks.
- The largest step between two samples is 0.033 (5.1.0: 0.099). The largest step between two 20 ms levels is 7.8 dB (5.1.0: 22.5 dB).
- In the breath between two mantras the Sa series is 20 dB above the high accent's series.
- A stop falls to silence in about 4 seconds with no step.
- Processor load, with the piece written three seconds ahead as on a phone: about 13 percent of one 2.1 GHz Xeon core. The hall is over half of that.
- On the real page at 412 by 880, light and dark: the lines light at 1.6, 8.1, 13.6 and 19.85 s, the second mantra begins at 28.35 s, the meaning and the count follow, the audio sleeps after the ring, and the console stays clean.

### Honest limits
- The voices are synthesised vowels. They carry the pitch, the pace and the vowels of the mantra. They do not say its consonants, and they are not a recording of a priest.
- No one listened to this as part of the checks. Measurement can balance a mix. It cannot say whether the result is beautiful.
- The meanings are a plain line by line reading, with "Sun" for Savitr. Likely, not a word for word translation.
- The hall is made at the phone's own sample rate. At 44.1 kHz its colour differs slightly from the 48 kHz one that was measured.

## 5.1.0 (2026-12-01)

5.0.0 cut too far: it turned Naad into a timer with three sounds. Naad is for sound, and Dhyan is the timer. This release makes it a sound board.

### Changed
- Every sound is on one screen. Tap one and it plays, tap it again and it stops. One tone and one background can play together. A Stop key appears while anything plays.
- Six tones: Focus (40 Hz beat), Calm (10 Hz beat), Gayatri, Om 136.1 Hz, 432 Hz, 528 Hz.
- Eight backgrounds: Rain, Thunderstorm, River, Jungle, Early morning, Late night, Cafe, Brown noise.
- Focus is the beat alone again. Add Brown noise or Rain under it yourself.
- The Gayatri is shown as plain text. The Vedic accent marks looked strange on screen. The guide voice still sings the three accents.
- Service worker shell cache is `naad-v12`.

### Removed
- The timer, the session lengths, the big circle and the end bell. Use Dhyan for timing.
- Nothing is saved on the phone any more: the app always opens silent.

### Lesson
- "Minimal" meant fewer steps to a sound, not fewer sounds. Before cutting a feature, check which app owns it.

## 5.0.0 (2026-12-01)

One circle. Tap it and study. The retro look is gone and the choices are down to three sounds and three lengths, which hide while a session runs.

### Added
- Gayatri: a tanpura on Sa (C sharp, 138.59 Hz) and a soft guide voice an octave up that sings the mantra's pitch line, so you can recite along. The three pitches are the three Vedic accents: anudatta 246.4 Hz, udatta 277.2 Hz, svarita 295.7 Hz. The line being sung is lit on screen and each mantra is counted. Checked by rendering the voice offline and measuring pitch and level every 0.23 s: the three pitches land where expected and no step between samples is larger than 0.004.
- Focus now carries soft brown noise under the 40 Hz beat, to mask the room.
- A soft bowl rings when a timed session ends.

### Changed
- `index.html` is rewritten in a plain clean style with the system font. No web font is loaded.
- The 4.0.0 screen is kept unchanged as `v4.html`. `full.html`, `sounds.js` and `audio/` are unchanged.
- Settings save under `naad5`.
- Service worker shell cache is `naad-v11` and now holds `v4.html`.

### Removed from the main screen
- Five tones, Own Hz, three backgrounds, both level sliders, two timer lengths and the old app link. See `REMOVED.md`.

### Honest limits
- No text fixes the Gayatri to a frequency. The accents are relative to the reciter's own Sa. The app's Sa is a common choice, not a prescribed one.
- The accent marks follow the commonly printed accented text. They were written from that text and not checked against a recording.

## 4.0.0 (2026-12-01)

Naad is now one simple screen. The old app is kept whole as `full.html`, and `REMOVED.md` lists everything that left the main screen and where it is.

### Added
- Gamma focus: a 40 Hz binaural beat, 340 Hz in the left ear and 380 Hz in the right. Earphones needed. Checked by rendering the tone offline and counting cycles in each channel.
- `REMOVED.md`, the log of what was removed.
- An "Old full app" link at the bottom of the screen.

### Changed
- `index.html` is rewritten: one display, one Play key for tone and background together, six tones, Own Hz, five backgrounds (one at a time), two level sliders, four timer keys.
- The old `index.html` (3.2.4) is renamed `full.html`, unchanged. `sounds.js` and `audio/` are unchanged.
- The simple screen saves under `naad4`. `full.html` keeps `naad`.
- The display shows the beat rate for a beat tone and names the pitch in each ear.
- Service worker shell cache is `naad-v10` and now holds `full.html`.

### Removed from the main screen
- Tabs, Library, Shastra and its practices, Guide, the "i" buttons, extra tone types and wave shapes, the frequency and beat sliders, 25 recordings, six noise colours, ambience mixing. All of it still runs in `full.html`.

## 3.2.4 (2026-11-30)

A screen recording showed the phone was still playing the 3.2.1 sound engine: the page was new but the browser's own cache kept the old `sounds.js`, so none of the fade fixes had reached it.

### Fixed
- `sounds.js` is loaded with a version query and the service worker asks the server every time, so a release reaches the phone on the next open.
- Breath swell is gentler for earphones: 10 dB between its quietest and loudest point (the recording measured 20 dB in the old engine).

### Changed
- The Guide tab credit shows the real version, 3.2.4.
- Service worker shell cache is `naad-v9`.

## 3.2.3 (2026-11-30)

### Fixed
- Breath tone: 3.2.2 took the swell down to silence, which left a dead gap and made the tone seem to jump back in. The swell is now a raised cosine in decibels between 14 dB down and full, so it never goes silent and rises at an even rate. Checked by rendering the tone offline and measuring the level every 100 ms.
- Tone fade in is an even 0.9 second ramp instead of a curve that lurches at the start.

### Changed
- Service worker shell cache is `naad-v8`.

## 3.2.2 (2026-11-30)

### Fixed
- Breath tone no longer jumps up and drops. It now starts from silence and follows a squared raised cosine, which the ear hears as an even rise and fall. Before, a plain sine moved the gain between 10% and 100%, so it began at half volume and sounded loud for most of the cycle.
- Every tone, the tanpura drone and the ambience now fade in and out over about a second instead of snapping on and off.
- Changing frequency glides to the new pitch.

### Changed
- Service worker shell cache is `naad-v7`.

## 3.2.1 (2026-11-30)

### Added
- Shastra tab: an "Om C#" Sa key at 136.10 Hz (Cousto's Earth year tone, the C sharp used to tune tanpura and bowls for Om). Every Shastra practice and drone can now sound on it.

### Changed
- The Sa keys sit in five columns.
- Service worker shell cache is `naad-v6`.

## 3.2.0 (2026-11-30)

The Shastra tab can now be practised, not only read.

### Added
- Nine one-tap practices: Om japa, Gayatri japa, Hanuman Chalisa path, Bhairav mantra japa (Kaal Bhairav or Batuk Bhairav), Ram naam japa, Gita path, Chakra bija round, Nada listening, Tanpura drone only. Each starts its sound at once and shows the verse, the steps, the pace and a count.
- `createChant()`: a tanpura style drone on Sa and Pa, and a pulse (manjira and wood taal, or a soft bell per mantra) that counts cycles and rings a bowl at the target.
- Text cards for the Gayatri (Rigveda 3.62.10), Manusmriti 2.85 on loud, whispered and silent japa, and the Bhairav mantras.
- Every text and study card has a Start this practice key in its info sheet.
- Breath pace can run at 5, 6 or 7.5 breaths a minute inside a practice.

### Changed
- Service worker shell cache is `naad-v5`.

## 3.1.0 (2026-11-30)

A Shastra tab: what the old texts say about sound, kept apart from the modern research.

### Added
- Shastra tab with 25 text cards (Rigveda, Yajurveda, Samaveda and Atharvaveda sources, the Upanishads, Yoga Sutra, Bhagavad Gita, Valmiki Ramayana, Ramcharitmanas, Hanuman Chalisa, Paniniya and Naradiya Shiksha, Natya Shastra, Sangita Ratnakara) and 5 cards on chanting research.
- Sounds tuned from the listener's own Sa: Om drone, Om with breath, the seven svaras, the three Vedic accents and the 22 shrutis.
- Tone type "Breath pace": a 10 second swell that paces breathing at 6 a minute.
- The research finding is stated at the top of the tab: no scripture gives a frequency in hertz.

### Changed
- Five tabs. The info sheet can carry its own headings (Source, Meaning, What it tells about sound, How sure).
- Service worker shell cache is `naad-v4`.

## 3.0.0 (2026-11-30)

The synthesised ambience is replaced by real recordings, the app takes the retro look of Dhyan, and every sound explains itself.

### Added
- Thirty real ambience recordings in `audio/`, openly licensed, cut into seamless loops and levelled to one loudness. Seven noise colours made in code: white, pink, brown, green, grey, blue, violet.
- Tone types: Pure, Binaural, Monaural, Isochronic. Wave shapes: sine, triangle, square, sawtooth.
- Library of 56 presets in six families: Brainwaves, Solfeggio, Tuning, Chakra, Planets, Clinical. "Mine" saves a whole setting.
- An **i** beside every sound, type and shape: what it is, what it is used for, how to use it, and an evidence label (Certain, Likely, Uncertain).
- Guide tab: safe listening level, session length, what the research supports. Sources in `docs/RESEARCH.md`.
- Retro display: seven-segment frequency readout and a trace of the wave shape. Day and night cases.
- `tools/mkaudio.py`, which builds the loops from the source recordings.

### Changed
- Ambience tiles play at once when tapped. One key stops or restarts the mix.
- The frequency slider is logarithmic, 20 to 2000 Hz. Typed values go from 1 to 20000 Hz.
- Service worker keeps recordings in their own cache, fetched once on first play.
- Old saves are upgraded in place.

### Removed
- All sixteen synthesised ambient scenes.
- The orb animation.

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
