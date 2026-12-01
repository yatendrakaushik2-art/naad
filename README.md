# Naad

A tone generator and ambience mixer for study and rest. It looks like a small 1980s bench instrument: one liquid-crystal display, hard keys, and an **i** beside every sound that says what it is, what it is used for, how to use it and how strong the evidence is.

Live: https://yatendrakaushik2-art.github.io/naad/

Naad is a single-page web app. It installs to the phone home screen, works offline, has no accounts, no ads and no tracking. Settings stay on the device.

## Contents

0. [Three pages](#three-pages-since-500)
1. [What it does](#what-it-does)
2. [Tone types and wave shapes](#tone-types-and-wave-shapes)
3. [The library](#the-library)
4. [Ambience](#ambience)
5. [Shastra](#shastra)
6. [Evidence labels](#evidence-labels)
7. [Project layout](#project-layout)
8. [Architecture](#architecture)
9. [Data model](#data-model)
10. [Running and testing locally](#running-and-testing-locally)
11. [Releasing](#releasing)
12. [Sound credits and licences](#sound-credits-and-licences)
13. [Design decisions](#design-decisions)
14. [Known limits](#known-limits)

## Three pages (since 5.0.0)

| Page | What it is |
| --- | --- |
| `index.html` | The main screen, and the one the link opens. A sound board: six tones (Focus 40 Hz beat, Calm 10 Hz beat, Gayatri, Om 136.1, 432, 528) and eight backgrounds. Tap a sound to play it, tap again to stop. One tone and one background can play together. No timer: Dhyan is the timer |
| `v4.html` | The 4.0.0 retro simple screen, unchanged: six tones, Own Hz, five backgrounds, level sliders |
| `full.html` | The full 3.2.4 app, unchanged: five tabs, 56 presets, 37 ambience sounds, Shastra, Guide, an **i** beside every sound |

All three use the same `sounds.js` and `audio/`. The main screen also loads `gayatri.js`. [REMOVED.md](REMOVED.md) lists everything that left the main screen and how to bring one item back.

### How the main screen is built

The script in `index.html` has five numbered sections. The first holds the two lists you would want to change:

- `TONES`: each tone is a recipe. `beat: [carrier, beat]` is a binaural beat, `pure: hertz` is one steady tone, `gayatri: true` starts the Gayatri from `gayatri.js`.
- `AMBS`: the backgrounds, as `[scene id, label]`. The id must be one from `NaadSound.SCENES`.

### The Gayatri (`gayatri.js`, since 5.2.0)

One file holds the whole piece: the score, the players and the room. It needs nothing from `sounds.js`, so it can be copied into Dhyan as it is.

| Layer | What it is |
| --- | --- |
| Tanpura | Four plucked strings (Pa, Sa, Sa, low Sa), each a little left or right |
| Men | Three voices on Sa (C sharp, 138.59 Hz). They chant the three Vedic accents and shape the vowel of every syllable |
| Women | Three voices an octave above, softer and further away |
| Bowl | One soft singing bowl on Sa as each mantra begins |
| Halo | Five quiet overtones of Sa that rise in the breath between two mantras |
| Hall | One long warm reverb that every layer shares |

What you would change is at the top of the file:

- `SA`, `BEAT`, `GAP`, `BREATH`: the pitch and the pace. One mantra takes 26.75 seconds.
- `MIX`: one level for each layer. Set a layer to 0 to hear the piece without it.
- `LINES`: the four lines. Each has the text for the screen, its meaning, how full it is sung (`lift`), and its syllables as `[pitch, beats, vowel, onset]`. Pitch is `L` (anudatta, 8/9 of Sa), `M` (udatta, Sa), `H` (svarita, 16/15 of Sa) or `R` (long svarita, rising from Sa).
- `VOWEL`: the three formants of each vowel.

How it works:

- A voice is an oscillator with the harmonics of a throat, sent through three band-pass filters. The filters are the mouth: moving them changes the vowel. A little hiss goes through the same filters, and that is the breath in the voice. No consonant is spoken. A stop is a short dip in level.
- `voicing()` works out from the filter maths how loud each vowel comes out on each pitch, and evens them. Without it some syllables boom and others vanish.
- The hall is a `ConvolverNode` fed with 3.4 seconds of shaped noise. The noise is made in code from a fixed seed, so it is the same hall on every visit.
- Syllables on Sa go to the hall at full level and the two accents at a seventh. What rings on after a line is then the home note, and not three neighbouring notes at once.
- `mantra()` writes one whole mantra onto the audio clock ahead of time, so it keeps time when the phone throttles the page. Every pitch, level and vowel change is a glide.
- A stop fades the players in under a second and lets the hall ring out. `TAIL` tells the page how long to keep the audio awake for that.

To measure a change, render it: `node tools/render-gayatri.js out.wav 60` (needs `npm i playwright`). Add a mix as JSON to hear one layer: `'{"tanpura":0,"women":0,"bowl":0,"halo":0}'` is the men alone. Read the loudness with `ffmpeg -i out.wav -af ebur128 -f null -`.

The meanings shown under the mantra are Likely. They follow the common reading, with "Sun" for Savitr and "we hold within" for dhimahi. Some scholars read dhimahi as "may we make our own".

Signal checks cannot judge beauty. The mix was balanced by measurement, and no one listened to it as part of the checks.

Everything below this section describes `full.html`, apart from Project layout and Releasing.

## What it does

| Tab | Purpose |
| --- | --- |
| Tone | Any frequency from 1 to 20000 Hz, four tone types, four wave shapes, level, stop timer |
| Library | 56 presets in six families, plus your own saved settings |
| Ambience | 30 real recordings and 7 noise colours that can be mixed, with or without a tone |
| Shastra | What the Vedas, Upanishads, Gita and Ramayana say about sound, and the sounds that follow from them |
| Guide | How loud, how long, what the research supports, day or night display |

The display and the two play keys stay on screen on every tab. Tone and ambience are independent: either plays without the other.

## Tone types and wave shapes

| Type | What reaches the ears | Headphones |
| --- | --- | --- |
| Pure | One steady tone | No |
| Binaural | Left ear gets `f - beat/2`, right ear gets `f + beat/2`. The beat is made in the brainstem | Required |
| Monaural | Both tones mixed first, so the beat is a real wave in the air | No |
| Isochronic | One tone switched on and off at the beat rate | No |
| Breath pace | One tone that swells for 5 seconds and fades for 5 | No |

Wave shapes: sine, triangle, square, sawtooth. The shape changes the tone colour only. Square and sawtooth are turned down in code because they sound louder at the same setting.

The beat rate runs from 0.5 to 45 Hz. Binaural beats are only heard up to about 30 Hz, so a faster preset switches the type to Isochronic.

## The library

| Family | Items | What they are |
| --- | --- | --- |
| Brainwaves | 16 | Beat rates from 0.5 Hz (slow delta) to 40 Hz (gamma), including 7.83 Hz |
| Solfeggio | 9 | 174, 285, 396, 417, 528, 639, 741, 852, 963 Hz |
| Tuning | 6 | 432, 440, 444, 256, 261.63 and 136.1 Hz |
| Chakra | 7 | The C scale mapping, 256 to 480 Hz |
| Planets | 13 | Hans Cousto's cosmic octave tones |
| Clinical | 5 | 128, 256 and 512 Hz tuning forks, 1 kHz, 4 kHz |
| Mine | any | Settings you saved from the Tone tab |

A Brainwaves preset sets the beat and turns on a beat type. Every other preset plays as a pure tone. Mine restores frequency, type, beat and shape together.

Left out on purpose: Rife "disease" frequencies and similar lists sold as cures. They have no evidence and invite harm.

## Ambience

Recordings: Rain, Heavy rain, Thunderstorm, Rain on window, Rain on tent, River, Ocean waves, Waterfall, Early morning, Late night, Night village, Jungle, Wind, Wind in trees, Fireplace, Frogs, Cafe, Library, Temple, City street, Train, In a train, Plane cabin, Boat, Ceiling fan, Clock, Keyboard, Wind chimes, Singing bowl, Cat purring.

Noise colours, made in code: white, pink, brown, green, grey, blue, violet.

A recording is downloaded the first time it is played (65 to 890 KB each, 12 MB for all thirty) and kept by the service worker, so it works offline from then on.

## Shastra

A separate tab, so that tradition and trial evidence are never mixed up.

The research finding that shapes it: no scripture gives a frequency in hertz. The texts speak of Om, of pitch as low, middle and high, of length in matras, of metre and of repetition. The numbers sold as "the Vedic frequency" (432 Hz, 136.1 Hz, 7.83 Hz) are modern. So every sound on this tab is a ratio above the listener's own Sa.

| Part | Content |
| --- | --- |
| Your Sa | The base note in Hz, typed or picked (C, Om C# 136.10, C#, G#, A) |
| Practice | Nine one-tap practices. Each starts the drone, pulse, tone, ambience and count its text asks for, and shows the verse and the steps |
| Pranava | Om drone, and Om with breath: the tone swells and fades 6 times a minute |
| Seven svaras | Sa Re Ga Ma Pa Dha Ni in just intonation (1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8) |
| Three Vedic accents | Anudatta, udatta, svarita as heard in common recitation today |
| What the texts say | 28 cards (each with a Start this practice key): Rigveda, Yajurveda, Samaveda and Atharvaveda sources, eight Upanishads, Yoga Sutra, Bhagavad Gita, Valmiki Ramayana, Ramcharitmanas, Hanuman Chalisa, the Shiksha manuals, Natya Shastra, Sangita Ratnakara, Manusmriti 2.85, the Gayatri, the Bhairav mantras |
| Research on chanting | 5 cards on mantra recitation, Om chanting and Vedic memorisation |
| Twenty-two shrutis | A modern reconstruction of Bharata's 22 steps |

Each text card gives the reference, the original line where it is short and certain, a plain meaning, what it tells about sound, and how sure the reading is. Meanings are paraphrases, not word for word translations.

### Practices

| Practice | What plays | Unit counted |
| --- | --- | --- |
| Om japa | Breath tone on Sa, swell in, chant on the fade | breath, bowl at 108 |
| Gayatri japa | Tanpura, a soft bell each mantra | mantra, bowl at 108 |
| Hanuman Chalisa path | Tanpura, manjira taal: 8 beats to each half line (16 matras), temple ambience | path, tapped |
| Bhairav mantra japa | Tanpura, bell each mantra; Kaal Bhairav or Batuk Bhairav mantra; night ambience | mantra, bowl at 108 |
| Ram naam japa | Tanpura, bell each mantra, temple ambience | mantra, bowl at 108 |
| Gita path | Tanpura, a stroke each pada, brighter on each shloka | shloka |
| Chakra bija round | Breath tone; Lam to Om, three breaths each | breath, bowl at 18 |
| Nada listening | Ocean thinning to silence over 10 minutes, 15 minute timer | none |
| Tanpura drone only | Tanpura on Sa and Pa | tapped |

Every practice has Slow, Normal and Brisk paces. The texts fix no tempo: the paces are set from metre (16 matras a charan, 8 syllables a pada) and ordinary recitation speed. The accompaniment comes from `createChant()` in `sounds.js`: four plucked strings (Pa below, Sa, Sa, low Sa) and a pulse scheduled two seconds ahead so it keeps time on a locked phone.

A fifth tone type, Breath pace, comes from this research: one tone with a 10 second swell, which paces breathing at 6 a minute.

## Evidence labels

Every **i** sheet ends with one label.

| Label | Meaning |
| --- | --- |
| Certain | Settled fact or an official standard |
| Likely | Supported by pooled trials, with limits |
| Uncertain | Little or no trial evidence |

The claims and their sources are in [docs/RESEARCH.md](docs/RESEARCH.md). Naad is a study and rest aid. It does not treat disease.

## Project layout

```
index.html            The main screen (5.2.0): markup, styles, script
gayatri.js            The Gayatri: score, choir, tanpura, bowl, hall
v4.html               The 4.0.0 retro simple screen, kept unchanged
full.html             The full 3.2.4 app, kept unchanged
REMOVED.md            What left the main screen in 4.0.0 and 5.0.0 and where it is
sounds.js             Sound engine and all reference text
audio/*.opus          Thirty ambience loops (Ogg Opus)
sw.js                 Service worker: offline shell, recordings cached on first play
manifest.webmanifest  Install metadata
icon-192.png, icon-512.png, icon.svg
tools/mkaudio.py      Builds audio/ from the source recordings
tools/render-gayatri.js  Renders the Gayatri to a WAV file, so the mix can be measured
docs/RESEARCH.md      Evidence behind every label, with links
CHANGELOG.md
```

[Dhyan](https://github.com/yatendrakaushik2-art/Dhyan), the Pomodoro timer, has its own recordings and an older copy of `sounds.js` for its tone. The two apps are released separately.

## Architecture

There is no build step and no dependency. `index.html` loads `sounds.js`, then its own script, which is split into numbered sections:

| # | Section | Owns |
| --- | --- | --- |
| 1 | State | The saved object `S`, upgrade from older saves |
| 2 | Helpers | `$`, `el`, `pair` (a key with its **i**), `toast` |
| 3 | Display | Seven-segment digits and the wave trace, both SVG |
| 4 | Audio | One `AudioContext`, tone, ambience mix, stop timer, media session |
| 5 | Tone tab | Frequency, type, beat, shape, level, timer |
| 6 | Library tab | Families and presets |
| 7 | Ambience tab | Groups and tiles |
| 8 | Shastra tab | Sa, the sounds tuned from it, practices, text and study cards |
| 9 | Info sheet | Fills the dialog from `NaadSound.info()` |
| 10 | Guide, navigation, boot | |

### The sound engine (`sounds.js`)

```js
NaadSound.GROUPS, SCENES            // ambience list: {id, name, g, file | noise, what, use, ev, credit, trim}
NaadSound.LIBRARY                   // tone families: {id, name, beat?, items: [[hz, name, text, ev?]]}
NaadSound.TYPES, SHAPES, GUIDE      // reference text
NaadSound.SHASTRA                   // {note, sa, om, svara, accent, shruti, texts, studies}
NaadSound.info(kind, id)            // {title, what, use, how, ev: [C|L|U, text], credit?}
NaadSound.create(ctx, dest, base)   // mixer: set(id, level), active(), state(id), stopAll(), onchange
NaadSound.createTone(ctx, dest)     // set({freq, mode, beat, wave, vol}), on(bool), isOn()
NaadSound.output(ctx)               // limiter in front of the speakers
NaadSound.keepAlive()               // silent looping audio that keeps sound alive with the screen off
```

- **Recordings** are fetched and decoded on first use and played as a looping `AudioBufferSourceNode`, which loops without a gap. Each start begins at a random point. The decoded buffer is dropped when the sound stops, so memory holds only what is playing.
- **Noise colours** are generated into an 8 second buffer whose tail is cross-faded into its head. Pink uses Paul Kellet's filter. Blue and violet are the first difference of pink and white. Green and grey are shaped by biquad filters at playback.
- **Tones** are oscillators into a two-channel merger. Isochronic gating is a sine LFO through a `tanh` wave shaper into the gain, which gives a soft-edged pulse with no click.
- **Level** follows `level squared`. Tones get a rough equal-loudness correction by frequency.

### How the recordings are prepared (`tools/mkaudio.py`)

Each source file is decoded, cut to a stretch of 15 to 90 seconds, and its tail is cross-faded into its head so the loop has no seam. Loudness is measured as gated block RMS and brought to one target. Stray peaks are rounded off with a soft limiter. Output is Ogg Opus at 64 kbit/s stereo or 40 kbit/s mono. The clock is cut to a whole number of ticks and the singing bowl keeps its strike untouched. Thunderstorm is thunder mixed over a bed of rain.

## Data model

One object in `localStorage` under the key `naad`:

```js
{
  v: 3,
  freq: 528,            // Hz
  mode: 'pure',         // pure | binaural | monaural | isochronic | breath
  sa: 138.59,           // the listener's base note for the Shastra tab, Hz
  beat: 10,             // Hz, used by the three beat types
  wave: 'sine',         // sine | triangle | square | sawtooth
  vol: 0.5,             // tone level, 0.05 to 1
  amb: { rain: 1 },     // chosen ambience ids
  nvol: 0.55,           // ambience level
  timer: 0,             // minutes, 0 = off
  fam: 'solf',          // open library family
  favs: [{ f, mode, beat, wave }],
  view: 'tone', theme: 'auto'
}
```

Saves from 1.x and 2.x are upgraded on load: `mode: 'tone'` becomes `pure`, old favourites gain a shape, unknown ambience ids are dropped.

## Running and testing locally

```
python3 -m http.server 8765
```

Open `http://localhost:8765`. The service worker registers only over HTTPS, so local runs always load fresh files.

Checks run before this release, in headless Chrome at 412 by 880:

- Every one of the 37 ambience sounds loads, decodes and produces signal. Levels at full slider sit within a narrow band.
- All 16 type and shape pairs produce signal. Binaural puts 395 Hz left and 405 Hz right for a 400 Hz carrier and 10 Hz beat.
- All 168 info sheets have every field. The 22 shruti ratios ascend. The breath tone completes one swell in 10 seconds.
- A 2.0.0 save upgrades with its frequency, beat, favourites and ambience intact.

No one has listened to these on a real phone speaker as part of the checks. Signal tests cannot judge taste.

## Releasing

1. Bump `SHELL` in `sw.js`. Bump `AUDIO` only if a recording changed.
2. Update the `?v=` on `sounds.js` and `gayatri.js` in `index.html`, and add a `CHANGELOG.md` entry. If something leaves the main screen, log it in `REMOVED.md`.
3. Commit and push `main`. GitHub Pages serves the branch.

## Sound credits and licences

| Sound | Author | Source | Licence |
| --- | --- | --- | --- |
| Rain, and the rain bed in Thunderstorm | alex36917 | [Freesound 524605](https://freesound.org/people/alex36917/sounds/524605/) | CC BY |
| River | gluckose | [Freesound 333987](https://freesound.org/people/gluckose/sounds/333987/) | CC0 |
| Ocean waves | Luftrum | [Freesound 48412](https://freesound.org/people/Luftrum/sounds/48412/) | CC BY |
| Early morning | kvgarlic | [Freesound 156826](https://freesound.org/people/kvgarlic/sounds/156826/) | CC0 |
| Late night | Lisa Redfern | [SoundBible 2083](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) | Public domain |
| Fireplace | ezwa | [SoundBible 1543](https://soundbible.com/1543-Fireplace.html) | Public domain |
| Boat | Falcet | [Freesound 439365](https://freesound.org/people/Falcet/sounds/439365/) | CC0 |
| All other recordings | various | [Moodist](https://github.com/remvze/moodist) sound set | Pixabay Content License or CC0 |

The first seven were taken from the [Blanket](https://github.com/rafaelmardojai/blanket) project, which edited them to loop. All files were cut, levelled and re-encoded for this app. The app code is the author's own.

## Design decisions

- **Recordings, not synthesis, for ambience.** Version 2 made rain, birds and a cafe from noise and oscillators. They did not sound real. Real recordings cost 12 MB and a licence table, and are worth it.
- **Synthesis for noise colours and tones.** These are defined by mathematics, so code is the exact source.
- **Synthesis for the Gayatri too.** A recording would fix the pitch, the pace and the singer, and bring a licence. Made in code, the score is the source: change a number and the mantra changes.
- **An i on every sound.** The claims around sound frequencies run far ahead of the evidence. The app shows the tradition and the trial evidence side by side and labels which is which.
- **Tone presets play pure.** A preset should sound the same every time it is tapped.
- **One file per concern.** `index.html` is the instrument, `sounds.js` is the engine and the reference text. No framework, no build.

## Known limits

- Phone speakers are weak below about 150 Hz. Low tones and slow binaural beats need headphones.
- The Gayatri's voices sing vowels only. They carry the pitch, the pace and the vowels of the mantra, and they do not say its consonants.
- Ogg Opus decoding needs Chrome, Firefox, Edge, or Safari 18.4 and later.
- Mobile browsers may pause audio in the background on some phones despite the keep-alive.
- The Moodist recordings do not carry per-file authorship, so they are credited as a set.

Made with love by Dr. Yatendra.
