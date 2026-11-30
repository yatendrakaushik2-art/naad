# What was taken off the main screen in 4.0.0

On 1 Dec 2026 Naad was cut down to one simple screen. Nothing was deleted from the repository. This file says what left the main screen and where each thing is now.

## Where everything went

| What you want back | Where it is |
| --- | --- |
| The whole old app, working | `full.html`. Open `https://yatendrakaushik2-art.github.io/naad/full.html`, or tap "Old full app" at the bottom of the main screen |
| The old app's code | `full.html` is the 3.2.4 `index.html`, moved without a change |
| The exact 3.2.4 release | Commit `b06e1dd` on `main` |
| The sound engine and all reference text | `sounds.js`, unchanged |
| All 30 recordings | `audio/`, unchanged |
| The research behind the labels | `docs/RESEARCH.md`, unchanged |

`full.html` keeps its own saved settings (storage key `naad`). The simple screen saves under `naad4`, so neither disturbs the other.

## Removed from the main screen

| Removed | What it was | In `full.html` | Data or code |
| --- | --- | --- | --- |
| Five tabs | Tone, Library, Ambience, Shastra, Guide | Bottom bar | Section 10 of the script |
| Library tab | 56 presets in six families: Brainwaves, Solfeggio, Tuning, Chakra, Planets, Clinical. Also "Mine", your saved settings | Library tab | `LIBRARY` in `sounds.js`, section 6 of the script |
| Shastra tab | Sa keys, svaras, Vedic accents, 22 shrutis, text and study cards from the Vedas, Upanishads, Gita and Ramayana | Shastra tab | `SHASTRA` in `sounds.js`, section 8 |
| Shastra practices | Om japa, Gayatri japa, Hanuman Chalisa path, Bhairav mantra japa, Ram naam japa, Gita path, Chakra bija round, Nada listening, Tanpura drone | Shastra tab, Practices | `createChant()` in `sounds.js`, "Practices" in section 8 |
| Guide tab | How loud, how long, what the research supports | Guide tab | `GUIDE` in `sounds.js` |
| The "i" button beside every sound | What it is, what it is used for, how to use it, evidence label C, L or U | Beside every key | `info()` and `shInfo()` in `sounds.js`, section 9 |
| Tone types | Monaural, Isochronic, Breath pace. The simple screen uses Pure and Binaural only | Tone tab, Type | `TYPES`, `createTone()` |
| Wave shapes | Triangle, Square, Sawtooth. The simple screen is sine only | Tone tab, Wave shape | `SHAPES` |
| Frequency slider and step keys | 20 to 2000 Hz slider, −10, −1, +1, +10 | Tone tab | Section 5 |
| Beat rate slider | Any beat from 0.5 to 45 Hz on any carrier | Tone tab, under Type | Section 5 |
| Wave trace | The small drawing of the wave shape in the display | Display | `drawScope()` in section 3 |
| 25 recordings | Heavy rain, Thunderstorm, Rain on window, Rain on tent, Ocean, Waterfall, Early morning, Night village, Jungle, Wind, Wind in trees, Fireplace, Frogs, Library, Temple, City street, Train, In a train, Plane cabin, Boat, Ceiling fan, Clock, Keyboard, Wind chimes, Singing bowl, Cat purring | Ambience tab | `SCENES` in `sounds.js`, files in `audio/` |
| Six noise colours | White, Pink, Green, Grey, Blue, Violet | Ambience tab, Noise colours | `noiseBuffer()` |
| Mixing several backgrounds | Two or three ambience sounds at once | Ambience tab | `create()` |
| Separate play keys | One key for the tone, one for the ambience | Under the display | Section 4 |
| Timer lengths | 15 and 90 minutes | Tone tab, Stop after | Section 5 |
| Day or night switch | Force light or dark. The simple screen follows the phone | Guide tab | `theme()` |

## Kept on the main screen

- Six tones: Gamma focus (40 Hz beat, 340 Hz left and 380 Hz right), Steady study (14 Hz beat), Calm focus (10 Hz beat), Om 136.1 Hz, 432 Hz, 528 Hz
- Own Hz: any pure tone from 20 to 2000 Hz
- Five backgrounds, one at a time: Rain, River, Night, Cafe, Brown noise
- Tone level and background level
- Stop after: Off, 25, 45, 60 minutes
- One Play key for everything

## Bringing one thing back

The two lists at the top of the script in `index.html` decide what is on the screen.

- A tone: add a line to `TONES`. Give `freq` alone for a pure tone, or `freq` and `beat` for a binaural beat (left ear is `freq - beat/2`, right ear is `freq + beat/2`).
- A background: add `['id', 'Label']` to `AMBS`. The id must be one from `SCENES` in `sounds.js`.
- A timer length: add the minutes to `TIMERS`.

Anything bigger, such as a tab, is easier to copy across from `full.html`.
