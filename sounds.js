/*
 * sounds.js: the sound engine and reference text of Naad.
 * Dhyan carries an older copy for its tone generator and has its own recordings,
 * so the two files are no longer kept identical.
 *
 * What it gives the page (window.NaadSound):
 *   GROUPS, SCENES   the ambience list. Real recordings in audio/, noise colours made in code.
 *   LIBRARY          every tone family (brainwave beats, Solfeggio, tunings, chakra, planets, clinical).
 *   TYPES, SHAPES    the four tone types and four waveforms.
 *   GUIDE            the listening guide shown in Naad.
 *   SHASTRA          what the Vedas, Upanishads, Gita and Ramayana say about sound, and the sounds that follow.
 *   info(kind, id)   the text behind each "i" button: what it is, what it is used for,
 *                    how to use it, and how strong the evidence is.
 *   create(ctx, dest, base)   ambience mixer. Loads a recording on first use.
 *   createTone(ctx, dest)     tone generator (pure, binaural, monaural, isochronic).
 *   output(ctx)               limiter in front of the speakers.
 *   keepAlive()               silent looping <audio> so phones keep playing with the screen off.
 *
 * Evidence labels follow one rule everywhere:  C = Certain, L = Likely, U = Uncertain.
 * Sources for every claim are listed in docs/RESEARCH.md of the Naad repo.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ 1. AMBIENCE DATA */

  var GROUPS = [['rain', 'Rain'], ['water', 'Water'], ['nature', 'Nature'], ['place', 'Places'],
                ['travel', 'Travel'], ['thing', 'Objects'], ['noise', 'Noise colours']];

  var EV = {
    nature: ['L', 'A pooled analysis of 18 studies found natural sounds lowered stress and annoyance and improved mood. Water sounds did best for general wellbeing and birdsong did best for stress.'],
    rain:   ['L', 'Counted with natural water sounds, which did best for general wellbeing in a pooled analysis of 18 studies. Rain alone has not been tested separately.'],
    speech: ['U', 'In one set of experiments about 70 dB of background chatter helped creative tasks and 85 dB hurt them. Nothing shows it helps memorising. Speech you can follow usually harms reading.'],
    none:   ['U', 'No trials on this sound. Treat it as a masking sound that you either find pleasant or do not.'],
    noise:  ['L', 'Pooled trials: steady white or pink noise gave a small attention gain in people with ADHD symptoms and a small loss in people without. For sleep, a review of 34 studies found no strong evidence and no harm from short use.'],
    brown:  ['U', 'No trial has tested this colour. The pooled noise trials covered white and pink only.']
  };
  var HOW = {
    amb: 'Keep it below normal speaking level. If you have to raise your voice over it, it is too loud. Hold one steady level and mix two or three sounds at most.',
    noise: 'Use it to cover a noisy room, not as a booster. Keep it soft and steady. If you do not have attention problems, silence may serve you better.'
  };
  var MOOD = 'Recording from the Moodist open sound set (Pixabay licence or CC0).';

  // id, name, group, what it is, what people use it for, evidence key, credit, loudness trim
  var SCENES = [
    ['rain', 'Rain', 'rain', 'Steady rain falling outdoors.', 'Masking chatter and traffic while reading. Winding down.', 'rain', 'Recording: alex36917, Freesound, CC BY.', 1],
    ['heavyrain', 'Heavy rain', 'rain', 'A dense downpour. Close to pink noise in shape.', 'Strong masking when the room is loud.', 'rain', MOOD, 0.9],
    ['storm', 'Thunderstorm', 'rain', 'Rain with rolling thunder every few seconds.', 'Relaxing or sleep. The claps can break concentration.', 'rain', 'Thunder from the Moodist open sound set, rain by alex36917 (Freesound, CC BY).', 0.9],
    ['window', 'Rain on window', 'rain', 'Drops tapping on glass, heard from indoors.', 'A soft, close sound for reading.', 'rain', MOOD, 1],
    ['tent', 'Rain on tent', 'rain', 'Rain drumming on tent cloth.', 'Sleep and rest.', 'rain', MOOD, 1],

    ['river', 'River', 'water', 'A stream running over stones.', 'Masking, and calm between study blocks.', 'nature', 'Recording: gluckose, Freesound, CC0.', 1],
    ['ocean', 'Ocean waves', 'water', 'Waves rolling in and drawing back.', 'Slow breathing, rest, sleep.', 'nature', 'Recording: Luftrum, Freesound, CC BY.', 1],
    ['waterfall', 'Waterfall', 'water', 'A steady wide rush of falling water.', 'Heavy masking. Sounds close to white noise.', 'nature', MOOD, 0.85],

    ['morning', 'Early morning', 'nature', 'Birdsong at dawn.', 'A light, fresh background for morning study.', 'nature', 'Recording: kvgarlic, Freesound, CC0.', 1],
    ['night', 'Late night', 'nature', 'Crickets on a summer night.', 'Evening study and winding down.', 'nature', 'Recording: Lisa Redfern, SoundBible, public domain.', 1],
    ['village', 'Night village', 'nature', 'A quiet village after dark, with distant sounds.', 'Evening study and winding down.', 'nature', MOOD, 1],
    ['jungle', 'Jungle', 'nature', 'Dense forest with birds and insects.', 'A lively natural background.', 'nature', MOOD, 1],
    ['wind', 'Wind', 'nature', 'Open wind rising and falling.', 'Soft masking with slow movement.', 'nature', MOOD, 1],
    ['trees', 'Wind in trees', 'nature', 'Leaves moving in a breeze.', 'Soft masking with slow movement.', 'nature', MOOD, 1],
    ['fire', 'Fireplace', 'nature', 'Wood fire crackling in a hearth.', 'A warm, quiet background.', 'none', 'Recording: ezwa, SoundBible, public domain.', 1],
    ['frogs', 'Frogs', 'nature', 'Frogs calling near water at night.', 'A natural night background.', 'nature', MOOD, 1],

    ['cafe', 'Cafe', 'place', 'Coffee shop chatter with cups and plates.', 'People who find silence hard to work in.', 'speech', MOOD, 1],
    ['library', 'Library', 'place', 'A quiet reading room: pages, steps, a cough.', 'Feeling of company without speech.', 'none', MOOD, 1],
    ['temple', 'Temple', 'place', 'Temple hall with bells and soft movement.', 'Prayer, japa, quiet sitting.', 'none', MOOD, 1],
    ['city', 'City street', 'place', 'A busy street heard from a distance.', 'People who work best with life around them.', 'none', MOOD, 1],

    ['train', 'Train', 'travel', 'A train rolling on the track.', 'A steady rhythm for long reading.', 'none', MOOD, 1],
    ['intrain', 'In a train', 'travel', 'The coach interior: hum and gentle rattle.', 'A steady rhythm for long reading.', 'none', MOOD, 1],
    ['plane', 'Plane cabin', 'travel', 'The even roar inside a cruising aircraft. Close to brown noise.', 'Deep masking.', 'none', MOOD, 1],
    ['boat', 'Boat', 'travel', 'A wooden boat creaking on calm water.', 'Rest.', 'none', 'Recording: Falcet, Freesound, CC0.', 1],

    ['fan', 'Ceiling fan', 'thing', 'The hum and swish of a fan.', 'Familiar masking sound for sleep and study.', 'none', MOOD, 1],
    ['clock', 'Clock', 'thing', 'A clock ticking once a second.', 'Pacing. Some people find it irritating.', 'none', MOOD, 0.7],
    ['keyboard', 'Keyboard', 'thing', 'Someone typing nearby.', 'Feeling of working alongside someone.', 'none', MOOD, 0.7],
    ['chimes', 'Wind chimes', 'thing', 'Metal chimes moving in a light wind.', 'Relaxing. Too tuneful for hard reading.', 'none', MOOD, 0.85],
    ['bowl', 'Singing bowl', 'thing', 'A metal bowl struck and left to ring.', 'Meditation and breathing practice.', 'none', MOOD, 1],
    ['purr', 'Cat purring', 'thing', 'A cat purring close by.', 'Comfort and rest.', 'none', MOOD, 0.8],

    ['white', 'White noise', 'noise', 'Equal energy at every frequency. Sounds like a bright hiss.', 'Masking sudden sounds. The colour used in most trials.', 'noise', 'Made in the app.', 1],
    ['pink', 'Pink noise', 'noise', 'Energy falls 3 dB per octave, so each octave carries equal energy. Softer than white.', 'Masking for study and sleep.', 'noise', 'Made in the app.', 1],
    ['brown', 'Brown noise', 'noise', 'Energy falls 6 dB per octave. A deep rumble like a distant waterfall.', 'Masking for people who find white noise harsh.', 'brown', 'Made in the app.', 1],
    ['green', 'Green noise', 'noise', 'Noise centred on the middle of hearing, around 500 Hz. Sounds like a far river.', 'A gentle, natural sounding mask.', 'brown', 'Made in the app.', 1],
    ['grey', 'Grey noise', 'noise', 'Noise shaped so that every pitch sounds equally loud to the ear.', 'An even mask at low volume.', 'brown', 'Made in the app.', 1],
    ['blue', 'Blue noise', 'noise', 'Energy rises 3 dB per octave. A thin, bright hiss.', 'Covering high pitched sounds. Keep it soft.', 'brown', 'Made in the app.', 1],
    ['violet', 'Violet noise', 'noise', 'Energy rises 6 dB per octave. Very bright.', 'Sometimes used to cover tinnitus. Keep it soft.', 'brown', 'Made in the app.', 1]
  ].map(function (r) {
    return { id: r[0], name: r[1], g: r[2], what: r[3], use: r[4], ev: r[5], credit: r[6], trim: r[7],
             noise: r[2] === 'noise' ? r[0] : null, file: r[2] === 'noise' ? null : r[0] + '.opus' };
  });

  /* ------------------------------------------------------------------ 2. TONE DATA */

  var BEAT_EV = ['L', 'Likely for the effect, Uncertain for how it works. Two pooled analyses of binaural beat trials found a moderate benefit (g about 0.4) for attention, memory and anxiety. But only 5 of 14 EEG studies showed the brain following the beat.'];
  var BEAT_HOW = 'Choose Binaural (headphones needed), Monaural or Isochronic as the type. Keep the carrier tone between 200 and 500 Hz. Listen for 10 to 30 minutes at low volume. In trials, listening before the task, or before and during it, worked better than during it alone.';
  var TONE_HOW = 'Low volume, 10 to 20 minutes, speaker or headphones. Sine or triangle is the gentlest shape. Phone speakers are weak below about 150 Hz, so use headphones for low tones.';

  var TYPES = [
    { id: 'pure', name: 'Pure', what: 'One steady tone, the same in both ears.', use: 'A reference pitch, or a drone for chanting, breathing and sitting.',
      ev: ['U', 'No trial shows that one steady pitch does more than another. The calm comes from a steady, quiet sound.'], how: TONE_HOW },
    { id: 'binaural', name: 'Binaural', what: 'Each ear gets a slightly different tone. The brainstem joins them and you hear a slow pulse at the difference. The pulse does not exist in the air.',
      use: 'Relaxing, focus, sleep onset, depending on the beat rate.', ev: BEAT_EV,
      how: 'Headphones are required. Both tones must be under 1000 Hz and the beat is heard best with a carrier near 400 Hz and a rate from 1 to 30 Hz. ' + BEAT_HOW },
    { id: 'monaural', name: 'Monaural', what: 'Two close tones are mixed before they reach the ear, so the beat is a real wave in the air.',
      use: 'The same aims as binaural beats, without headphones.', ev: ['U', 'Far fewer studies than binaural beats. Brain responses to the beat are at least as strong, but outcome trials are scarce.'],
      how: 'Works on a speaker. ' + BEAT_HOW },
    { id: 'isochronic', name: 'Isochronic', what: 'One tone switched on and off at the beat rate. A sharp, even pulse.',
      use: 'The same aims as binaural beats. The only type that carries 40 Hz clearly.', ev: ['U', 'Barely studied. In one review of 17 entrainment studies only 2 used isochronic tones.'],
      how: 'Works on a speaker. Some people find the pulsing tiring, so start with 10 minutes. ' + BEAT_HOW },
    { id: 'breath', name: 'Breath pace', what: 'One tone that swells for 5 seconds and fades for 5. One rise and fall is one breath, 6 a minute.',
      use: 'Pacing japa or slow breathing before study.',
      ev: ['L', 'In a BMJ study of 23 adults, mantra recitation slowed breathing to about 6 a minute and improved baroreflex sensitivity. The gain comes from the pace, not the pitch.'],
      how: 'Breathe in as the tone rises, out as it falls. 5 to 10 minutes. Stop if you feel light headed.' }
  ];

  var SHAPES = [
    { id: 'sine', name: 'Sine', what: 'A single frequency with no overtones. The cleanest tone.', use: 'The standard for beats and for every preset here.' },
    { id: 'triangle', name: 'Triangle', what: 'The base tone plus weak odd overtones that fade fast. Slightly warmer than sine.', use: 'Easier to hear on small speakers.' },
    { id: 'square', name: 'Square', what: 'The base tone plus strong odd overtones. Hollow and buzzy, like an old video game.', use: 'Cutting through noise. Tiring over long sessions.' },
    { id: 'sawtooth', name: 'Sawtooth', what: 'The base tone plus every overtone. Bright and brassy.', use: 'A rich drone. Tiring over long sessions.' }
  ];
  SHAPES.forEach(function (s) {
    s.ev = ['L', 'The shape changes the tone colour only. Certain as physics. Trials nearly always use sine tones, so no health claim attaches to any other shape.'];
    s.how = 'Use sine for beats. Square and sawtooth sound louder at the same setting, so the app turns them down. Keep them soft.';
  });

  var BANDS = [[0, 4, 'Delta', '0.5 to 4 Hz', 'deep sleep'], [4, 8, 'Theta', '4 to 8 Hz', 'drowsiness and light sleep'],
               [8, 13, 'Alpha', '8 to 13 Hz', 'relaxed wakefulness with eyes closed'], [13, 30, 'Beta', '13 to 30 Hz', 'alert, active thinking'],
               [30, 101, 'Gamma', 'above 30 Hz', 'intense attention and sensory binding']];
  function band(hz) { for (var i = 0; i < BANDS.length; i++) if (hz < BANDS[i][1]) return BANDS[i]; return BANDS[4]; }

  var SOLF_EV = ['U', 'These numbers come from a 1970s numerology reading of Bible verse numbers, not from physiology. No controlled trial shows that any one of them does what is claimed. A few very small studies of 528 Hz music reported lower stress.'];
  var PLANET_EV = ['U', 'The arithmetic is Certain: Hans Cousto (1978) doubled each orbit or rotation frequency octave by octave until it could be heard. No health effect has been shown.'];
  var CHAKRA_EV = ['U', 'A traditional mapping of the seven notes of a C scale to the seven chakras. Another tradition uses the Solfeggio numbers (396 to 963) instead. Neither has physiological evidence.'];

  // Each item: [hertz, short name, what it is / what is claimed]
  var LIBRARY = [
    { id: 'brain', name: 'Brainwaves', beat: true,
      note: 'These are beat rates, not tones. Tapping one sets the beat and switches the type to Binaural if it was Pure.',
      items: [[0.5, 'Slow delta', 'deepest sleep'], [1, 'Delta', 'deep sleep'], [2, 'Delta', 'deep sleep'], [3, 'Delta', 'deep rest'],
              [4, 'Theta', 'falling asleep'], [6, 'Theta', 'meditation'], [7.83, 'Schumann', 'grounding'], [8, 'Alpha', 'calm'],
              [10, 'Alpha', 'calm focus'], [12, 'Alpha', 'relaxed alertness'], [14, 'Low beta', 'steady study'], [18, 'Beta', 'alert work'],
              [20, 'Beta', 'active thinking'], [25, 'High beta', 'high alertness'], [30, 'Beta/gamma', 'peak alertness'], [40, 'Gamma', 'intense focus']] },
    { id: 'solf', name: 'Solfeggio', ev: SOLF_EV, how: TONE_HOW,
      items: [[174, 'Ease', 'Claimed to ease pain and tension.'], [285, 'Restore', 'Claimed to help tissue heal.'],
              [396, 'Release', 'Claimed to release guilt and fear. Root chakra in the Solfeggio mapping.'],
              [417, 'Change', 'Claimed to clear past trouble and ease change. Sacral chakra.'],
              [528, 'Renewal', 'Called the love frequency. Claimed to transform and even repair DNA. Solar plexus chakra.'],
              [639, 'Connection', 'Claimed to improve relationships. Heart chakra.'], [741, 'Clarity', 'Claimed to cleanse and awaken intuition. Throat chakra.'],
              [852, 'Intuition', 'Claimed to restore spiritual order. Third eye chakra.'], [963, 'Stillness', 'Claimed to connect to oneness. Crown chakra.']] },
    { id: 'tune', name: 'Tuning', how: TONE_HOW,
      items: [[432, 'A at 432', 'The note A tuned 8 Hz below standard. Claimed to be calmer and more natural.',
               ['U', 'Small trials of music tuned to 432 Hz found a slightly larger fall in heart rate than standard tuning (about 3 against 1 beats per minute in one 43 patient crossover trial). A single steady tone was not what they tested.']],
              [440, 'Concert A', 'The international standard pitch for the A above middle C.', ['C', 'A reference pitch. No health claim.']],
              [444, 'A at 444', 'The note A tuned so the C above it lands on 528 Hz.', SOLF_EV],
              [256, 'Scientific C', 'Middle C set to 256 Hz, a power of two. Also the pitch of the C256 tuning fork.', ['C', 'A reference pitch. No health claim.']],
              [261.63, 'Middle C', 'Middle C in standard tuning.', ['C', 'A reference pitch. No health claim.']],
              [136.1, 'Om', 'The Earth year tone. Used to tune tanpura and singing bowls for Om chanting.', PLANET_EV]] },
    { id: 'chakra', name: 'Chakra', ev: CHAKRA_EV, how: TONE_HOW,
      items: [[256, 'Root', 'Note C. Muladhara.'], [288, 'Sacral', 'Note D. Svadhisthana.'], [320, 'Solar plexus', 'Note E. Manipura.'],
              [341.3, 'Heart', 'Note F. Anahata.'], [384, 'Throat', 'Note G. Vishuddha.'], [426.7, 'Third eye', 'Note A. Ajna.'], [480, 'Crown', 'Note B. Sahasrara.']] },
    { id: 'planet', name: 'Planets', ev: PLANET_EV, how: TONE_HOW,
      items: [[126.22, 'Sun', 'Cousto sun tone.'], [136.1, 'Earth year', 'One orbit of the Earth, raised 32 octaves. The Om tone.'],
              [194.18, 'Earth day', 'One turn of the Earth, raised 24 octaves.'], [172.06, 'Platonic year', 'The 25,920 year wobble of the Earth axis.'],
              [210.42, 'Moon', 'One synodic month, new moon to new moon.'], [141.27, 'Mercury', 'Orbit of Mercury.'], [221.23, 'Venus', 'Orbit of Venus.'],
              [144.72, 'Mars', 'Orbit of Mars.'], [183.58, 'Jupiter', 'Orbit of Jupiter.'], [147.85, 'Saturn', 'Orbit of Saturn.'],
              [207.36, 'Uranus', 'Orbit of Uranus.'], [211.44, 'Neptune', 'Orbit of Neptune.'], [140.25, 'Pluto', 'Orbit of Pluto. Some tables give 140.64.']] },
    { id: 'clinic', name: 'Clinical', ev: ['C', 'A standard reference tone in medicine. Not a therapy.'],
      how: 'For reference and ear training. Low volume, a few seconds at a time.',
      items: [[128, 'C128 fork', 'The tuning fork used to test vibration sense.'], [256, 'C256 fork', 'Lower fork, sometimes used for Rinne and Weber tests.'],
              [512, 'C512 fork', 'The standard fork for Rinne and Weber tests.'], [1000, '1 kHz', 'The reference tone for audiometry and sound level meters.'],
              [4000, '4 kHz', 'Where noise damage first shows as a notch on the audiogram. Keep this one very soft.']] }
  ];

  var GUIDE = [
    ['Quick start', ['Tone tab: set a frequency, choose a type and a shape, press Play.',
                     'Library tab: tap any preset. The i beside it says what it is and how sure the evidence is.',
                     'Ambience tab: tap a sound to add it to the mix. It plays with or without a tone.',
                     'Shastra tab: what the Vedas, Upanishads, Gita and Ramayana say about sound, kept apart from the modern research.',
                     'Timer stops everything when it runs out.']],
    ['How loud, how long', ['Certain: the WHO safe listening limit is 80 dB for up to 40 hours a week. At 90 dB it drops to 4 hours a week.',
                     'Normal talk is about 60 dB. Stay below that. If someone speaking normally next to you is hard to hear, turn it down.',
                     'Trials used 10 to 30 minute sessions. Longer exposure gave bigger effects in the pooled analysis.',
                     'Stop if you get a headache, dizziness or ringing in the ears.']],
    ['What the research supports', ['Likely: nature sounds lower stress. Water and birdsong did best.',
                     'Likely: binaural beats give a moderate lift to attention and memory, best when heard before the task.',
                     'Likely: steady noise helps attention a little in ADHD and hurts it a little without ADHD.',
                     'Uncertain: Solfeggio, chakra and planet tones. The claims are tradition, not trials.',
                     'Uncertain: 40 Hz. Daily light and sound at 40 Hz missed its main endpoint in the phase 3 Alzheimer trial (HOPE, Nov 2026). Nothing shows a study benefit in healthy people.']],
    ['Labels', ['Certain: settled fact or an official standard.', 'Likely: supported by pooled trials, with limits.', 'Uncertain: little or no trial evidence.',
                'None of this treats disease. It is a study and rest aid.']]
  ];

  function fmtHz(f) { return (Math.round(f * 100) / 100) + ' Hz'; }

  /* The text behind every "i" button. kind: 'amb' | 'type' | 'shape' | family id. */
  function info(kind, id) {
    var x, fam, it, b;
    if (kind === 'practice' || kind === 'om' || kind === 'svara' || kind === 'accent' || kind === 'shruti' || kind === 'text' || kind === 'study') return shInfo(kind, id);
    if (kind === 'amb') {
      x = SCENES.filter(function (s) { return s.id === id; })[0]; if (!x) return null;
      return { title: x.name, what: x.what, use: x.use, how: x.noise ? HOW.noise : HOW.amb, ev: EV[x.ev], credit: x.credit };
    }
    if (kind === 'type' || kind === 'shape') {
      x = (kind === 'type' ? TYPES : SHAPES).filter(function (s) { return s.id === id; })[0]; if (!x) return null;
      return { title: x.name + (kind === 'type' ? ' tone' : ' wave'), what: x.what, use: x.use, how: x.how, ev: x.ev };
    }
    fam = LIBRARY.filter(function (f) { return f.id === kind; })[0]; if (!fam) return null;
    it = fam.items.filter(function (i) { return i[0] === +id; })[0]; if (!it) return null;
    if (fam.beat) {
      b = band(it[0]);
      x = { title: fmtHz(it[0]) + ' ' + it[1] + ' beat',
            what: 'A beat of ' + fmtHz(it[0]) + ' sits in the ' + b[2] + ' band (' + b[3] + '). On EEG this band goes with ' + b[4] + '. Certain.',
            use: 'Claimed for ' + it[2] + '.', how: BEAT_HOW, ev: BEAT_EV };
      if (it[0] === 7.83) {
        x.what = '7.83 Hz is the main electromagnetic resonance of the gap between the ground and the ionosphere, driven by lightning. It is a radio wave, not a sound. Certain.';
        x.ev = ['U', 'Health claims for the Schumann resonance have no good evidence. As a sound beat this is simply a rate on the theta and alpha border.'];
      }
      if (it[0] === 40) {
        x.how = 'Binaural beats are heard only up to about 30 Hz, so use Isochronic or Monaural here. ' + BEAT_HOW;
        x.ev = ['U', 'In Alzheimer disease, one hour a day of 40 Hz light and sound was safe in small trials but missed its main endpoint in the phase 3 HOPE trial (Nov 2026). No trial shows a study benefit in healthy people.'];
      }
      if (it[0] < 1) x.how = 'Very slow. You will feel a swell every two seconds more than hear a beat. ' + BEAT_HOW;
      return x;
    }
    return { title: fmtHz(it[0]) + ' ' + it[1], what: it[2], use: fam.id === 'clinic' ? 'Bedside testing and calibration.' : 'Meditation, chanting and rest, by tradition.',
             how: fam.how, ev: it[3] || fam.ev };
  }

  /* ------------------------------------------------------------------ 2b. SHASTRA: SOUND IN THE TEXTS */

  /*
   * What the Vedas, Upanishads, Gita, Ramayana and the old sound manuals say about sound,
   * and the few playable sounds that follow from them honestly. No text gives a number in hertz,
   * so every pitch here is a ratio above the listener's own Sa.
   */
  var SH_HOW = 'Set your Sa first. Hum with the tone until your voice and the tone stop wavering against each other. Low volume. Triangle shape is easier to hear on a phone speaker.';
  var SVARA_EV = ['L', 'The seven names are Certain: they are in the Naradiya Shiksha and the Natya Shastra. The ratio is the modern just intonation value. The old texts fix a note by ear and by its count of shrutis, never by a ratio.'];
  var ACCENT_EV = ['L', 'The three accents are Certain: Panini defines them (Ashtadhyayi 1.2.29 to 31) and Rigveda manuscripts mark them. The steps used here follow the common South Indian recitation heard today. How the accent sounded in Vedic times is still debated.'];
  var SHRUTI_EV = ['U', 'The Natya Shastra counts 22 shrutis but gives no ratios and no string lengths. Bharata says the ear decides. These ratios are a modern reconstruction, and scholars do not agree on it.'];
  var TEXT_OK = 'The text says this.';

  var SHASTRA = {
    /*
     * Practices: one tap starts everything a text asks for, and the sheet says what to do.
     *   tone     null, or the tone to play: ratio a/b above Sa, a mode and a wave
     *   drone    tanpura on Sa and Pa
     *   bpm, cycle, tick   the pulse. One cycle is one unit of recitation (unit).
     *   pace     beats a minute at Slow, Normal, Brisk
     *   auto     the app counts each cycle. Otherwise the reciter taps the counter.
     *   target   cycles before the closing bowl. 0 = no end.
     *   seq/per  a list of syllables, each held for per cycles
     *   amb      ambience to mix in, id: level. fade: the ambience thins to silence over fade minutes.
     */
    practice: [
      { id: 'om', name: 'Om japa', sub: 'Breath tone · 108', basis: 'Mandukya, Prashna 5, Gita 8.13, Yoga Sutra 1.28',
        sk: ['ॐ'], tone: { a: 1, b: 1, mode: 'breath', wave: 'triangle' }, drone: false, tick: 'none', pace: [5, 6, 7.5], cycle: 1, auto: true, target: 108, unit: 'breath', timer: 0,
        steps: ['Sit straight. Tap Start. The tone swells for 5 seconds and fades for 5.',
                'As it swells, breathe in through the nose.',
                'As it fades, chant one Om on the out breath: A from the open mouth, U as the lips round, a long M with the lips closed. Feel the M hum in the head and chest.',
                'Keep all three measures, as Prashna Upanishad 5 asks, and rest a moment in the silence at the end, the fourth of the Mandukya.',
                'The app counts each breath and rings a bowl at 108.',
                'Chant aloud. The research effect is from chanting aloud, not from listening.'] },
      { id: 'gayatri', name: 'Gayatri japa', sub: 'Tanpura · bell per mantra · 108', basis: 'Rigveda 3.62.10, Gita 10.35',
        sk: ['ॐ भूर्भुवः स्वः।\nतत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि।\nधियो यो नः प्रचोदयात्॥'],
        tone: null, drone: true, tick: 'bell', pace: [4, 5, 6.5], cycle: 1, auto: true, target: 108, unit: 'mantra', timer: 0,
        steps: ['Tap Start. Hum with the tanpura until your voice settles on Sa.',
                'One full mantra to each soft bell. The bell is the start of the next mantra.',
                'Three padas of eight syllables. Take a short breath after each pada if you need to.',
                'For Vedic recitation use the three tones on this page: anudatta low, udatta middle, svarita a step up.',
                'The app counts and a bowl rings at 108. Then sit quietly for a minute.'] },
      { id: 'chalisa', name: 'Hanuman Chalisa path', sub: 'Tanpura · manjira taal', basis: 'Hanuman Chalisa, Kishkindha Kanda 3.28 to 3.33, Paniniya Shiksha',
        sk: ['श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि।\nबरनउँ रघुबर बिमल जसु, जो दायकु फल चारि॥'],
        tone: null, drone: true, tick: 'taal', pace: [60, 76, 96], cycle: 8, auto: false, target: 0, unit: 'path', timer: 0, amb: { temple: 0.3 },
        steps: ['Tap Start. The tanpura gives your Sa. Hum until there is no wobble against it, then begin the first doha.',
                'Each half line (one charan, 16 matras) gets 8 beats: two matras a beat. The bright manjira stroke starts each half line, the wood strokes keep the walk.',
                'Take your breath at the ॥ at the end of each full line, inside the last beat.',
                'Keep the voice in the middle register, from the chest and throat, not too fast and not too slow. This is how Rama describes Hanuman\'s own speech.',
                'If the pace feels rushed or slow, change it below. A whole path at Normal takes about ten minutes.',
                'Tap the counter after each full path. The Chalisa itself speaks of reciting it a hundred times: जो सत बार पाठ कर कोई।'] },
      { id: 'bhairav', name: 'Bhairav mantra japa', sub: 'Low tanpura · bell per mantra · 108', basis: 'Bhairav worship tradition, Manusmriti 2.85, Paniniya Shiksha',
        sk: ['ॐ कालभैरवाय नमः', 'ॐ ह्रीं बटुकाय आपदुद्धारणाय कुरु कुरु बटुकाय ह्रीं'], skName: ['Kaal Bhairav', 'Batuk Bhairav'], skPace: [[12, 15, 20], [6.5, 8.5, 11]],
        tone: null, drone: true, tick: 'bell', pace: [12, 15, 20], cycle: 1, auto: true, target: 108, unit: 'mantra', timer: 0, amb: { night: 0.22 },
        steps: ['Pick the mantra you were given or the one you use. Tap Start.',
                'Set your Sa low enough that the mantra sits easily in the chest. The low register (mandra) is the one the Paniniya Shiksha places in the chest.',
                'One mantra to each soft bell. Change the pace below until it fits your breath. The short mantra is about 4 seconds, the Batuk mantra about 7.',
                'Say it aloud, or move the lips with almost no sound (upanshu), or only in the mind. Manusmriti 2.85 ranks the whispered japa above the loud one, and the silent one above both.',
                'Hold the meaning as you repeat (Yoga Sutra 1.28). The app counts and rings a bowl at 108.',
                'A crickets night ambience is mixed in softly. Clear it from the Ambience key if you want silence.'] },
      { id: 'ram', name: 'Ram naam japa', sub: 'Tanpura · bell per mantra · 108', basis: 'Ramcharitmanas Bal Kanda doha 21, Gita 10.25',
        sk: ['श्री राम जय राम जय जय राम'], tone: null, drone: true, tick: 'bell', pace: [10, 12, 15], cycle: 1, auto: true, target: 108, unit: 'mantra', timer: 0, amb: { temple: 0.25 },
        steps: ['Tap Start and hum to the tanpura until you are on Sa.',
                'One mantra to each bell. Let it sit on the tongue, as Tulsidas says: the lamp of the Name at the doorstep of the tongue.',
                'Even, unhurried, the same each time. Japa is the offering the Gita names as Krishna himself (10.25).',
                'The app counts and rings a bowl at 108.'] },
      { id: 'gita', name: 'Gita path', sub: 'Tanpura · a stroke per pada', basis: 'Bhagavad Gita 17.15, anushtubh metre',
        sk: ['धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः।\nमामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय॥'],
        tone: null, drone: true, tick: 'taal', pace: [16, 20, 26], cycle: 4, auto: true, target: 0, unit: 'shloka', timer: 0,
        steps: ['Open your Gita at the chapter you are reading. Tap Start.',
                'Most verses are anushtubh: four padas of eight syllables. One pada to each stroke. The bright stroke starts each shloka.',
                'Breathe after the second pada, at the half verse.',
                'Longer trishtubh verses (eleven syllables a pada, as in chapter 11) need the Slow pace.',
                'The app counts shlokas. Daily recitation (svadhyaya) is itself named a tapas of speech in 17.15.'] },
      { id: 'bija', name: 'Chakra bija round', sub: 'Breath tone · 3 breaths each', basis: 'Shat Chakra Nirupana',
        sk: ['लं'], seq: ['लं · Lam · Muladhara', 'वं · Vam · Svadhishthana', 'रं · Ram · Manipura', 'यं · Yam · Anahata', 'हं · Ham · Vishuddha', 'ॐ · Om · Ajna'], per: 3,
        tone: { a: 1, b: 1, mode: 'breath', wave: 'triangle' }, drone: false, tick: 'none', pace: [5, 6, 7.5], cycle: 1, auto: true, target: 18, unit: 'breath', timer: 0,
        steps: ['Tap Start. Breathe in as the tone swells, chant the syllable as it fades.',
                'The syllable to chant is shown above. Each one gets three breaths, from Lam at the base to Om between the brows.',
                'End the M of each syllable with closed lips so it hums.',
                'One round is 18 breaths, about three minutes. A bowl rings at the end.',
                'The text gives syllables, not frequencies. The hertz tables for chakras are modern.'] },
      { id: 'nada', name: 'Nada listening', sub: 'Ocean fading to silence · 15 min', basis: 'Nada Bindu Upanishad 31 to 41, Maitri Upanishad 6.22, Hatha Yoga Pradipika 4',
        sk: [], tone: null, drone: false, tick: 'none', pace: [0, 0, 0], cycle: 1, auto: false, target: 0, unit: '', timer: 15, amb: { ocean: 0.5 }, fade: 10,
        steps: ['Sit still and tap Start. You hear the ocean, the first of the inner sounds the Nada Bindu names.',
                'Close the ears with the thumbs, as the Maitri Upanishad says, and the eyes with the fingers if you like.',
                'Listen inside, in the right ear. Let the outer ocean lead you to the sound inside.',
                'The ocean thins to silence over 10 minutes. Keep listening. The text says the inner sound becomes finer: bell, flute, vina, bees.',
                'The timer ends the session at 15 minutes.'] },
      { id: 'drone', name: 'Tanpura drone only', sub: 'For any stotra or mantra', basis: 'Naradiya Shiksha, Sangita Ratnakara',
        sk: [], tone: null, drone: true, tick: 'none', pace: [0, 0, 0], cycle: 1, auto: false, target: 0, unit: 'path', timer: 0,
        steps: ['A plain tanpura on your Sa and Pa, nothing else.',
                'Use it for any aarti, stotra or mantra of your own. Tap the counter yourself if you are counting.',
                'Set your Sa below so the drone fits your voice.'] }
    ],
    note: 'No scripture gives a frequency in hertz. The texts speak of Om, of pitch as low, middle and high, of length counted in matras, of metre, and of repetition. So the sounds here are tuned from your own Sa, the way the tradition does it. Numbers sold as the Vedic frequency (432 Hz, 136.1 Hz, 7.83 Hz) are modern. Certain.',
    sa: [[130.81, 'C'], [136.1, 'Om C#'], [138.59, 'C#'], [207.65, 'G#'], [220, 'A']],
    om: [
      { id: 'drone', name: 'Om drone', sub: 'A steady Sa', mode: 'pure',
        what: 'A steady tone at your Sa to chant Om against. The texts fix no pitch for Om. Any note you can hold with ease is correct.',
        use: 'Japa of Om, and settling before study.',
        how: 'Breathe in. Chant A, U, M over one long breath, then rest in the silence after it, as the Mandukya Upanishad describes. 10 to 15 minutes.',
        ev: ['L', 'Small studies only. Five minutes of loud Om chanting raised parasympathetic heart rhythm measures, and a 12 person brain scan study showed calmer limbic areas. The pitch itself has not been tested.'] },
      { id: 'breath', name: 'Om with breath', sub: '6 breaths a minute', mode: 'breath',
        what: 'The same Sa, swelling for 5 seconds and fading for 5. One rise and fall is one breath.',
        use: 'Keeping japa at the pace that mantra recitation settles into on its own.',
        how: 'Breathe in as the tone rises. Chant or breathe out as it falls. That is 6 breaths a minute. Stop if you feel light headed.',
        ev: ['L', 'In a BMJ study of 23 adults, reciting a mantra slowed breathing to about 6 a minute and improved baroreflex sensitivity. The gain comes from the pace of breathing, not from a pitch.'] }
    ],
    // id, short name, full name, ratio top, ratio bottom, the animal call the Naradiya Shiksha gives it
    svara: [['sa', 'Sa', 'Shadja', 1, 1, 'the peacock'], ['re', 'Re', 'Rishabha', 9, 8, 'the bull'], ['ga', 'Ga', 'Gandhara', 5, 4, 'the goat'],
            ['ma', 'Ma', 'Madhyama', 4, 3, 'the heron'], ['pa', 'Pa', 'Panchama', 3, 2, 'the cuckoo in spring'], ['dha', 'Dha', 'Dhaivata', 5, 3, 'the horse'],
            ['ni', 'Ni', 'Nishada', 15, 8, 'the elephant'], ['sa2', 'Upper Sa', 'Tara Shadja', 2, 1, 'the peacock, an octave up']],
    accent: [['anu', 'Anudatta', 'Not raised. The low tone before the accent.', 8, 9], ['uda', 'Udatta', 'Raised. The main accent, sung on the middle tone.', 1, 1],
             ['sva', 'Svarita', 'Sounded. The tone after the accent, a step above.', 16, 15]],
    // position, modern note label, ratio
    shruti: [[1, 'Sa', 1, 1], [2, 'Re komal, low', 256, 243], [3, 'Re komal, high', 16, 15], [4, 'Re, low', 10, 9], [5, 'Re, high', 9, 8],
             [6, 'Ga komal, low', 32, 27], [7, 'Ga komal, high', 6, 5], [8, 'Ga, low', 5, 4], [9, 'Ga, high', 81, 64], [10, 'Ma, low', 4, 3],
             [11, 'Ma, high', 27, 20], [12, 'Ma tivra, low', 45, 32], [13, 'Ma tivra, high', 729, 512], [14, 'Pa', 3, 2], [15, 'Dha komal, low', 128, 81],
             [16, 'Dha komal, high', 8, 5], [17, 'Dha, low', 5, 3], [18, 'Dha, high', 27, 16], [19, 'Ni komal, low', 16, 9], [20, 'Ni komal, high', 9, 5],
             [21, 'Ni, low', 15, 8], [22, 'Ni, high', 243, 128]],
    texts: [
      { id: 'rv', ref: 'Rigveda 1.164.45', title: 'Four quarters of speech',
        sk: 'चत्वारि वाक्परिमिता पदानि तानि विदुर्ब्राह्मणा ये मनीषिणः।\nगुहा त्रीणि निहिता नेङ्गयन्ति तुरीयं वाचो मनुष्या वदन्ति॥',
        mean: 'Speech is measured in four quarters. The wise know them. Three are kept hidden and do not stir. People speak only the fourth.',
        sound: 'Audible sound is a quarter of speech. The rest is silent. Later teachers named the four para, pashyanti, madhyama and vaikhari.',
        ev: ['C', TEXT_OK + ' The four names are later. Bhartrihari (5th century) lists three levels, and Sayana (14th century) reads this verse as four. Older readings in the Shatapatha Brahmana and Nirukta differ.'] },
      { id: 'vak', ref: 'Rigveda 10.71 and 10.125', title: 'Speech as a goddess',
        sk: 'अहं राष्ट्री संगमनी वसूनां चिकितुषी प्रथमा यज्ञियानाम्।',
        mean: 'Hymn 10.125 is spoken by Vak, speech herself: I am the queen, the gatherer of riches, the knowing one, first among those worthy of worship. Hymn 10.71 tells how the first seers gave names to things.',
        sound: 'The oldest layer treats sound as a power in its own right, before any theory of pitch.', ev: ['C', TEXT_OK] },
      { id: 'tait', ref: 'Taittiriya Upanishad 1.2 and 1.8 (Krishna Yajurveda)', title: 'Six parts of right sound',
        sk: 'शीक्षां व्याख्यास्यामः। वर्णः स्वरः। मात्रा बलम्। साम सन्तानः।\nओमिति ब्रह्म। ओमितीदं सर्वम्।',
        mean: 'We will explain pronunciation: the letter, the pitch, the length, the force, the evenness, the flow. And later: Om is Brahman. Om is all this.',
        sound: 'The first checklist for chanting. Pitch (svara) is one of six things to get right, with length and evenness beside it. Nothing is given as a number.', ev: ['C', TEXT_OK] },
      { id: 'isha', ref: 'Yajurveda 40.17 (Isha Upanishad 17)', title: 'Om at the last breath',
        sk: 'वायुरनिलममृतमथेदं भस्मान्तं शरीरम्।\nॐ क्रतो स्मर कृतं स्मर क्रतो स्मर कृतं स्मर॥',
        mean: 'Let breath join the deathless wind and this body end in ash. Om. Mind, remember. Remember what was done.',
        sound: 'Om stands inside the Samhita itself, joined to the breath.', ev: ['C', TEXT_OK] },
      { id: 'chand', ref: 'Chandogya Upanishad 1.1.1 to 1.1.3 (Samaveda)', title: 'Om is the high chant',
        sk: 'ओमित्येतदक्षरमुद्गीथमुपासीत।',
        mean: 'Meditate on the syllable Om as the udgitha, the high chant. The essence of beings is earth, of earth water, of water plants, of plants a person, of a person speech, of speech the Rik, of the Rik the Saman, of the Saman the udgitha.',
        sound: 'Sung sound is placed above spoken sound. The Samaveda is the Rigveda set to melody.', ev: ['C', TEXT_OK] },
      { id: 'saman', ref: 'Samaveda practice, Naradiya Shiksha, Paniniya Shiksha 12', title: 'Three accents become seven notes',
        mean: 'The Rigveda is recited on three pitches. Saman singing uses seven. The Naradiya Shiksha names the seven and ties each to a call: peacock Sa, bull Re, goat Ga, heron Ma, cuckoo Pa, horse Dha, elephant Ni. The Paniniya Shiksha says Ni and Ga come from udatta, Re and Dha from anudatta, and Sa, Ma, Pa from svarita.',
        sound: 'Pitch is taught by ear and by nature, never by a number. This is the root of the seven svaras on this page.',
        ev: ['L', 'The teaching is Certain. Verse numbers and a few of the animals differ between editions.'] },
      { id: 'mand', ref: 'Mandukya Upanishad 1 to 12 (Atharvaveda)', title: 'A, U, M and the silence',
        sk: 'ओमित्येतदक्षरमिदं सर्वम्।',
        mean: 'Om, this syllable, is all this. A is the waking state, U is dream, M is deep sleep. The fourth has no measure. It is silent, and it is the Self.',
        sound: 'Om has three sounded parts and a fourth that is silence. The pause after the chant is part of the chant.', ev: ['C', TEXT_OK] },
      { id: 'prashna', ref: 'Prashna Upanishad 5.1 to 5.7 (Atharvaveda)', title: 'One, two or three measures',
        mean: 'A student asks what one gains by meditating on Om until death. The answer: Om of one measure brings a quick return to this world, two measures the world of the moon, and all three measures joined lead beyond return.',
        sound: 'Length matters. The full Om is three measures, held without a break.', ev: ['C', TEXT_OK] },
      { id: 'mund', ref: 'Mundaka Upanishad 2.2.4 (Atharvaveda)', title: 'Om is the bow',
        sk: 'प्रणवो धनुः शरो ह्यात्मा ब्रह्म तल्लक्ष्यमुच्यते।\nअप्रमत्तेन वेद्धव्यं शरवत्तन्मयो भवेत्॥',
        mean: 'Om is the bow, the self is the arrow, Brahman is the target. Hit it without distraction, and become one with it as the arrow does.',
        sound: 'Sound is a tool for one pointed attention. That is the use the texts care about.', ev: ['C', TEXT_OK] },
      { id: 'katha', ref: 'Katha Upanishad 1.2.15 to 1.2.16 (Krishna Yajurveda)', title: 'The word all Vedas declare',
        sk: 'एतद्ध्येवाक्षरं ब्रह्म एतद्ध्येवाक्षरं परम्।\nएतद्ध्येवाक्षरं ज्ञात्वा यो यदिच्छति तस्य तत्॥',
        mean: 'The word that all the Vedas declare, I tell you briefly: it is Om. This syllable is Brahman. This syllable is the highest.',
        sound: 'One syllable is held to carry the whole teaching.', ev: ['C', TEXT_OK] },
      { id: 'maitri', ref: 'Maitri Upanishad 6.22 (Krishna Yajurveda)', title: 'Sound and the soundless',
        sk: 'द्वे वाव ब्रह्मणी अभिध्येये शब्दश्चाशब्दश्च।\nअथ शब्देनैवाशब्दमाविष्क्रियते।',
        mean: 'There are two Brahmans to meditate on: sound and the soundless. By sound alone the soundless is revealed. Those who close the ears with the thumbs hear the sound in the space of the heart, likened to rivers, a bell, a bronze vessel, a wheel, frogs, rain, and speech in a still place.',
        sound: 'First use of the idea of Shabda Brahman. Sound is the way in, silence is the goal.',
        ev: ['L', TEXT_OK + ' The list of seven likenesses varies a little between translations.'] },
      { id: 'nada', ref: 'Nada Bindu Upanishad 31 to 41', title: 'The inner sounds',
        mean: 'Sitting still, the yogi listens for the inner sound in the right ear. At first it is like the ocean, clouds, a kettle drum, a waterfall. In the middle like a drum, a bell, a horn. At the end like tinkling bells, a flute, a vina, bees. The mind that rests in it stops running after the senses.',
        sound: 'This is anahata nada, the unstruck sound, heard in silence. The app is named after it. Ocean, bell, flute and the hum of bees are the nearest outer sounds.', ev: ['C', TEXT_OK] },
      { id: 'yoga', ref: 'Yoga Sutra 1.27 to 1.28', title: 'Repeat it and hold its meaning',
        sk: 'तस्य वाचकः प्रणवः। तज्जपस्तदर्थभावनम्।',
        mean: 'His name is Om. Repeat it, and dwell on what it means.',
        sound: 'Japa is repetition with attention. Sound alone is half of it.', ev: ['C', TEXT_OK] },
      { id: 'bg7', ref: 'Bhagavad Gita 7.8', title: 'I am the sound in space',
        sk: 'रसोऽहमप्सु कौन्तेय प्रभास्मि शशिसूर्ययोः।\nप्रणवः सर्ववेदेषु शब्दः खे पौरुषं नृषु॥',
        mean: 'I am the taste in water, the light of the moon and sun, Om in all the Vedas, sound in space, and manhood in men.',
        sound: 'Sound is named as the quality of space (akasha), and Om as the essence of the Vedas.', ev: ['C', TEXT_OK] },
      { id: 'bg8', ref: 'Bhagavad Gita 8.12 to 8.13', title: 'Om with the breath gathered',
        sk: 'सर्वद्वाराणि संयम्य मनो हृदि निरुध्य च।\nमूर्ध्न्याधायात्मनः प्राणमास्थितो योगधारणाम्॥\nओमित्येकाक्षरं ब्रह्म व्याहरन्मामनुस्मरन्।\nयः प्रयाति त्यजन्देहं स याति परमां गतिम्॥',
        mean: 'Closing the gates of the body, holding the mind in the heart and the breath at the crown, steady in yoga, saying the one syllable Om and remembering Me: one who leaves the body so reaches the highest goal.',
        sound: 'Om is tied to posture, breath and remembrance together. It is a practice, not a tone to play.', ev: ['C', TEXT_OK] },
      { id: 'bg10', ref: 'Bhagavad Gita 10.22, 10.25, 10.35', title: 'Saman, the one syllable, japa, Gayatri',
        sk: 'वेदानां सामवेदोऽस्मि।\nगिरामस्म्येकमक्षरम्। यज्ञानां जपयज्ञोऽस्मि।\nबृहत्साम तथा साम्नां गायत्री छन्दसामहम्।',
        mean: 'Of the Vedas I am the Samaveda. Of words I am the one syllable. Of offerings I am japa. Of chants I am the Brihat Saman, and of metres the Gayatri.',
        sound: 'Krishna chooses the sung Veda, the single syllable, quiet repetition and a metre of 24 syllables. Melody, brevity, repetition and rhythm.', ev: ['C', TEXT_OK] },
      { id: 'bg17', ref: 'Bhagavad Gita 17.15 and 17.23 to 17.24', title: 'Discipline of speech. Om Tat Sat',
        sk: 'अनुद्वेगकरं वाक्यं सत्यं प्रियहितं च यत्।\nस्वाध्यायाभ्यसनं चैव वाङ्मयं तप उच्यते॥\nॐ तत्सदिति निर्देशो ब्रह्मणस्त्रिविधः स्मृतः।',
        mean: 'Words that do not wound, that are true, kind and helpful, and steady daily recitation: this is the discipline of speech. Om Tat Sat is the threefold name of Brahman, so every act of offering, giving and discipline begins with Om.',
        sound: 'The Gita cares more about what speech does than how it is pitched. Daily recitation is itself counted as tapas.', ev: ['C', TEXT_OK] },
      { id: 'ram', ref: 'Valmiki Ramayana, Kishkindha Kanda 3.28 to 3.33', title: 'Rama on Hanuman’s voice',
        sk: 'उरःस्थं कण्ठगं वाक्यं वर्तते मध्यमे स्वरे।',
        mean: 'Rama tells Lakshmana: no one could speak like this without training in the Rig, Yajur and Sama Vedas. His words are neither too many nor unclear, neither slow nor rushed. They rise from the chest and the throat and stay in the middle tone. Speech that sounds from the three places would win over even an enemy with his sword raised.',
        sound: 'A full description of a trained voice: three resonance places (chest, throat, head), middle pitch, even pace. It matches the Shiksha manuals.',
        ev: ['C', TEXT_OK + ' Some manuscripts do not carry these verses.'] },
      { id: 'manas', ref: 'Ramcharitmanas, Bal Kanda, doha 21', title: 'The Name on the tongue',
        sk: 'राम नाम मनिदीप धरु जीह देहरीं द्वार।\nतुलसी भीतर बाहेरहुँ जौं चाहसि उजिआर॥',
        mean: 'Tulsidas says: set the jewel lamp of Rama’s name on the doorstep of the tongue, if you want light both inside and outside.',
        sound: 'The whole praise of the Name is about repetition, not pitch. The poem itself moves in chaupai lines of 16 matras and doha lines of 13 and 11, which gives it its steady walking beat.', ev: ['C', TEXT_OK] },
      { id: 'chalisa', ref: 'Hanuman Chalisa', title: 'Forty verses of japa',
        sk: 'नासै रोग हरै सब पीरा। जपत निरंतर हनुमत बीरा॥',
        mean: 'Illness ends and every pain goes for one who keeps repeating the name of brave Hanuman. Elsewhere it promises freedom to one who recites it a hundred times.',
        sound: 'Two dohas, forty chaupais, one closing doha. Each chaupai line has 16 matras, so it is chanted on an even four beat pulse. The text asks for steady repetition. It names no pitch and no frequency.',
        ev: ['C', TEXT_OK + ' Whether recitation changes health has almost no trial evidence.'] },
      { id: 'gayatri', ref: 'Rigveda 3.62.10', title: 'The Gayatri mantra', practice: 'gayatri',
        sk: 'तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि।\nधियो यो नः प्रचोदयात्॥',
        mean: 'We meditate on the radiance of Savitr, most worthy. May he move our minds. Om and the three vyahritis (bhur bhuvah svah) are placed before it in recitation.',
        sound: 'Three padas of eight syllables, 24 in all, the metre the Gita names in 10.35. Recited on the three Vedic accents.', ev: ['C', TEXT_OK + ' Adding Om and the vyahritis is from later ritual texts.'] },
      { id: 'manu', ref: 'Manusmriti 2.85', title: 'Loud, whispered and silent japa', practice: 'bhairav',
        sk: 'विधियज्ञाज्जपयज्ञो विशिष्टो दशभिर्गुणैः।\nउपांशुः स्याच्छतगुणः साहस्रो मानसः स्मृतः॥',
        mean: 'The offering of japa is ten times greater than the ritual offering. Whispered japa is a hundred times greater, and japa in the mind a thousand times.',
        sound: 'Three ways to sound a mantra: aloud, with the lips barely moving, and silently. The quieter the sound, the higher it is ranked.', ev: ['C', TEXT_OK] },
      { id: 'bhairav', ref: 'Bhairav mantras, tantric tradition', title: 'Kaal Bhairav and Batuk Bhairav', practice: 'bhairav',
        sk: 'ॐ कालभैरवाय नमः\nॐ ह्रीं बटुकाय आपदुद्धारणाय कुरु कुरु बटुकाय ह्रीं',
        mean: 'The first is a name mantra: Om, salutation to Kaal Bhairav. The second is the Batuk Bhairav mantra for rescue from trouble (apad uddharana), recited with the Batuk Bhairav stotra.',
        sound: 'No Bhairav text gives a pitch or a frequency. They ask for a set count of japa, often 108 on a mala, with attention. Hrim is a seed syllable that ends in a humming M.',
        ev: ['U', 'The mantras are in wide use. Printed stotra books credit the Batuk mantra to the Rudrayamala Tantra; I could not check that against a critical edition. The count of 108 is tradition.'] },
      { id: 'panini', ref: 'Paniniya Shiksha 6 to 10', title: 'How the voice is made',
        mean: 'The self gathers a meaning with the intellect and moves the mind to speak. The mind strikes the fire of the body, and the fire drives the breath. Breath moving in the chest gives the low tone (mandra), in the throat the middle tone, in the head the high tone (tara).',
        sound: 'Three registers from three places in the body. This is why chanting is taught as low, middle and high, and why the same teaching appears in the Ramayana verse above.', ev: ['C', TEXT_OK] },
      { id: 'natya', ref: 'Natya Shastra, chapter 28', title: 'Seven notes, twenty-two shrutis',
        mean: 'Bharata names the seven svaras and counts the shrutis in each: Sa 4, Ri 3, Ga 2, Ma 4, Pa 4, Dha 3, Ni 2. He shows the shruti by ear, on two vinas tuned alike, lowering one string by step.',
        sound: 'The octave is 22 steps of hearing. Bharata gives no ratio and no string length. The ear is the judge.', ev: ['C', TEXT_OK] },
      { id: 'ratna', ref: 'Sangita Ratnakara 1.3 (13th century)', title: 'Nada, struck and unstruck',
        sk: 'नकारं प्राणनामानं दकारमनलं विदुः।\nजातः प्राणाग्निसंयोगात्तेन नादोऽभिधीयते॥',
        mean: 'Na is known as breath and da as fire. Born from the meeting of breath and fire, it is called nada. Nada is of two kinds: anahata, the unstruck sound that sages meditate on, and ahata, the struck sound, which pleases people and is the ground of music.',
        sound: 'The source of the word Naad as this app uses it. The 22 shrutis are placed in three registers: heart, throat and head.',
        ev: ['C', TEXT_OK + ' This is a music treatise, not scripture.'] },
      { id: 'hatha', ref: 'Hatha Yoga Pradipika, chapter 4 (15th century)', title: 'Listening as a practice',
        mean: 'Nada anusandhana, steady listening to the inner sound, is praised as the best of the ways to still the mind. The sound passes through four stages, from loud to very fine.',
        sound: 'A method, not a tone: sit, close the ears, and listen. The same teaching as the Nada Bindu Upanishad.',
        ev: ['L', TEXT_OK + ' Verse numbers differ between editions.'] },
      { id: 'chakra', ref: 'Shat Chakra Nirupana (16th century)', title: 'Seed syllables, not hertz',
        mean: 'Each of the six centres has a seed syllable: Lam, Vam, Ram, Yam, Ham and Om.',
        sound: 'The tradition gives each chakra a syllable to chant. The tables that give each chakra a frequency in hertz are from the 20th century.', ev: ['C', TEXT_OK] }
    ],
    studies: [
      { id: 'six', ref: 'Bernardi and others, BMJ 2001', title: 'Six breaths a minute',
        mean: 'In 23 healthy adults, reciting a mantra slowed breathing from about 14 to about 6 breaths a minute. Heart rhythm swings grew stronger and baroreflex sensitivity rose.',
        sound: 'Chant so that one line takes one slow breath of about 10 seconds. The Om with breath sound on this page keeps that pace.',
        ev: ['L', 'One small study, but slow paced breathing has wider support. The benefit comes from the breathing pace, not from any pitch.'] },
      { id: 'fmri', ref: 'NIMHANS pilot study, Int J Yoga 2011', title: 'Om and the limbic system',
        mean: 'In 12 volunteers, chanting Om aloud quietened limbic areas on fMRI, including the right amygdala. Saying a plain "ssss" did not.',
        sound: 'Chant aloud, so that the M hums in the ears and chest. Listening alone was not what they tested.',
        ev: ['U', 'A pilot study of 12 people. It measured a scan, not an outcome.'] },
      { id: 'hrv', ref: 'Int J Yoga 2022 (PubMed 35444369)', title: 'Five minutes of Om',
        mean: 'Five minutes of loud Om chanting raised the high frequency part of heart rate variability, a sign of parasympathetic activity. The effect was clearer in experienced yoga practitioners.',
        sound: 'Five minutes is enough to begin. Practice makes the effect stronger.', ev: ['U', 'Small, short and without a strong control.'] },
      { id: 'pandit', ref: 'Hartzell and others, NeuroImage 2016', title: 'Vedic memorisers',
        mean: '21 pandits who had memorised the Yajurveda from childhood had over 10 percent more grey matter across both hemispheres than 21 matched controls.',
        sound: 'This is about years of exact recitation from memory. It says nothing about listening to a frequency.',
        ev: ['L', 'A real difference between the groups. The study looked once, so it cannot prove that recitation caused it.'] },
      { id: 'hc', ref: 'Literature search, November 2026', title: 'Hanuman Chalisa trials',
        mean: 'There is almost no controlled research. One small report describes lower pulse and blood pressure after ten minutes.',
        sound: 'Recite it for its own sake. For a body effect, keep the pace even and the breath slow.', ev: ['U', 'Too little research to say anything.'] }
    ]
  };

  var PRACTICE_OF = { rv: 'nada', vak: 'drone', tait: 'gayatri', isha: 'om', chand: 'om', saman: 'drone', mand: 'om', prashna: 'om', mund: 'om', katha: 'om',
    maitri: 'nada', nada: 'nada', yoga: 'om', bg7: 'om', bg8: 'om', bg10: 'gayatri', bg17: 'gita', ram: 'chalisa', manas: 'ram', chalisa: 'chalisa',
    panini: 'bhairav', ratna: 'nada', hatha: 'nada', chakra: 'bija', six: 'om', fmri: 'om', hrv: 'om', pandit: 'gita', hc: 'chalisa' };
  SHASTRA.texts.concat(SHASTRA.studies).forEach(function (t) { if (!t.practice && PRACTICE_OF[t.id]) t.practice = PRACTICE_OF[t.id]; });

  function shFind(list, id) { return list.filter(function (x) { return (x.id || x[0]) == id; })[0]; }
  function shInfo(kind, id) {
    var x, t;
    if (kind === 'practice') {
      x = shFind(SHASTRA.practice, id); if (!x) return null;
      return { title: x.name, what: x.basis + (x.sk.length ? '\n' + x.sk.join('\n\n') : ''), use: x.sub, how: x.steps.join('\n'),
               ev: ['L', 'The practice follows the texts named above. The pace, the pulse and the drone are an aid the texts do not prescribe: they ask for steady, attentive repetition and give no frequency.'],
               heads: ['From the texts', 'What plays', 'What to do', 'How sure'], credit: 'Not a treatment. A practice aid.', practice: x.id };
    }
    if (kind === 'om') { x = shFind(SHASTRA.om, id); return x && { title: x.name, what: x.what, use: x.use, how: x.how, ev: x.ev }; }
    if (kind === 'svara') {
      x = shFind(SHASTRA.svara, id); if (!x) return null;
      return { title: x[1] + ', ' + x[2], what: x[2] + ' sits at ' + x[3] + '/' + x[4] + ' of your Sa. The Naradiya Shiksha likens it to the call of ' + x[5] + '.',
               use: 'The seven svaras are the frame of Saman singing and of every raga. Sa and Pa never move.', how: SH_HOW, ev: SVARA_EV };
    }
    if (kind === 'accent') {
      x = shFind(SHASTRA.accent, id); if (!x) return null;
      return { title: x[1], what: x[2] + ' Played here at ' + x[3] + '/' + x[4] + ' of your Sa.',
               use: 'Vedic recitation. Every syllable of the Rigveda carries one of the three.', how: 'Listen to the three in order: low, middle, high. Then recite a line you know on those three tones. ' + SH_HOW, ev: ACCENT_EV };
    }
    if (kind === 'shruti') {
      x = shFind(SHASTRA.shruti, id); if (!x) return null;
      return { title: 'Shruti ' + x[0] + ', ' + x[1], what: 'Step ' + x[0] + ' of 22 in the octave, at ' + x[2] + '/' + x[3] + ' of your Sa. The Sangita Ratnakara gives each shruti a name, from Tivra to Kshobhini.',
               use: 'Fine tuning of a raga. Two shrutis of one note differ by a comma, which a trained ear hears.', how: 'Play two neighbours one after the other and listen for the small shift. ' + SH_HOW, ev: SHRUTI_EV };
    }
    if (kind === 'text' || kind === 'study') {
      t = shFind(kind === 'text' ? SHASTRA.texts : SHASTRA.studies, id); if (!t) return null;
      return { title: t.title, what: t.ref + (t.sk ? '\n' + t.sk : ''), use: t.mean, how: t.sound, ev: t.ev,
               heads: kind === 'text' ? ['Source', 'Meaning', 'What it tells about sound', 'How sure'] : ['Study', 'Finding', 'How to use it', 'Evidence'],
               credit: kind === 'text' ? 'Meanings are plain paraphrases, not word for word translations.' : 'Not a treatment. A study and rest aid.', practice: t.practice };
    }
    return null;
  }

  /* ------------------------------------------------------------------ 3. NOISE COLOURS */

  function noiseBuffer(ctx, kind) {
    var sr = ctx.sampleRate, n = Math.floor(sr * 8), X = Math.floor(sr * 0.5), buf = ctx.createBuffer(2, n, sr);
    for (var ch = 0; ch < 2; ch++) {
      var raw = new Float32Array(n + X), i, w, last = 0, prev = 0, sum = 0;
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, p;
      for (i = 0; i < n + X; i++) {
        w = Math.random() * 2 - 1;
        if (kind === 'white' || kind === 'grey') raw[i] = w;
        else if (kind === 'violet') { raw[i] = w - prev; prev = w; }
        else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; raw[i] = last; }
        else {                                            // pink (Paul Kellet filter); blue is its slope turned over
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          p = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
          if (kind === 'blue') { raw[i] = p - prev; prev = p; } else raw[i] = p;
        }
      }
      var d = buf.getChannelData(ch);
      for (i = 0; i < n; i++) d[i] = raw[i];
      for (i = 0; i < X; i++) {                           // fold the tail into the head so the loop has no seam
        var t = i / X; d[i] = raw[n + i] * Math.cos(t * Math.PI / 2) + raw[i] * Math.sin(t * Math.PI / 2);
      }
      for (i = 0; i < n; i++) sum += d[i] * d[i];
      var g = 0.11 / Math.sqrt(sum / n);                  // every colour leaves here at the same level
      for (i = 0; i < n; i++) d[i] *= g;
    }
    return buf;
  }
  // colours that are shaped after the buffer: [filter type, frequency, Q, gain dB]
  var SHAPE_AFTER = {
    green: [['bandpass', 500, 0.55, 0]],
    grey: [['lowshelf', 160, 0, 11], ['peaking', 3400, 0.9, -7], ['highshelf', 9000, 0, 7]]
  };
  var NOISE_TRIM = { white: 0.6, pink: 0.75, brown: 1.1, blue: 0.5, violet: 0.42, green: 1.6, grey: 0.5 };   // by ear-weighted level, not raw RMS

  /* ------------------------------------------------------------------ 4. AMBIENCE MIXER */

  /*
   * create(ctx, dest, base) -> mixer
   *   set(id, level)   level 0..1. 0 stops the sound. The first call loads and decodes the recording.
   *   active()         ids that are switched on
   *   state(id)        'off' | 'loading' | 'on' | 'error'
   *   stopAll()
   *   onchange         optional function(id, state), called when a state changes
   */
  function create(ctx, dest, base) {
    base = base || 'audio/';
    var want = {}, live = {}, loading = {}, failed = {}, api;
    function sc(id) { return SCENES.filter(function (s) { return s.id === id; })[0]; }
    function tell(id) { if (api.onchange) try { api.onchange(id, api.state(id)); } catch (e) {} }
    function gainOf(s, level) { return level * level * 2 * s.trim * (s.noise ? NOISE_TRIM[s.noise] : 1); }
    function load(s) {
      if (loading[s.id]) return loading[s.id];
      var p = s.noise
        ? Promise.resolve().then(function () { return noiseBuffer(ctx, s.noise === 'green' ? 'pink' : s.noise); })
        : fetch(base + s.file).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
            .then(function (ab) { return new Promise(function (ok, no) { ctx.decodeAudioData(ab, ok, no); }); });
      loading[s.id] = p;
      p.then(function () { delete loading[s.id]; }, function () { delete loading[s.id]; });
      return p;
    }
    function start(s, buf) {
      var t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(), node = src, all = [src, g];
      src.buffer = buf; src.loop = true;
      (SHAPE_AFTER[s.noise] || []).forEach(function (f) {
        var q = ctx.createBiquadFilter(); q.type = f[0]; q.frequency.value = f[1]; if (f[2]) q.Q.value = f[2]; q.gain.value = f[3];
        node.connect(q); node = q; all.push(q);
      });
      g.gain.value = 0; node.connect(g); g.connect(dest);
      g.gain.setTargetAtTime(gainOf(s, want[s.id]), t, 0.4);
      src.start(t, Math.random() * buf.duration);         // begin somewhere new each time
      live[s.id] = { g: g, src: src, all: all };
    }
    function drop(id) {
      var n = live[id]; if (!n) return; delete live[id];
      n.g.gain.cancelScheduledValues(ctx.currentTime); n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
      setTimeout(function () { try { n.src.stop(); } catch (e) {} n.all.forEach(function (x) { try { x.disconnect(); } catch (e) {} }); }, 2200);
    }
    api = {
      onchange: null,
      set: function (id, level) {
        var s = sc(id); if (!s) return;
        if (!(level > 0)) { delete want[id]; delete failed[id]; drop(id); tell(id); return; }
        want[id] = level;
        if (live[id]) { live[id].g.gain.setTargetAtTime(gainOf(s, level), ctx.currentTime, 0.12); return; }
        delete failed[id];
        load(s).then(function (buf) { if (want[id] > 0 && !live[id]) start(s, buf); tell(id); },
                     function () { if (want[id] > 0) failed[id] = 1; tell(id); });
        tell(id);
      },
      level: function (id) { return want[id] || 0; },
      active: function () { return Object.keys(want); },
      state: function (id) { return !want[id] ? 'off' : live[id] ? 'on' : failed[id] ? 'error' : 'loading'; },
      stopAll: function () { Object.keys(want).forEach(function (id) { api.set(id, 0); }); }
    };
    return api;
  }

  /* ------------------------------------------------------------------ 5. TONE GENERATOR */

  /*
   * createTone(ctx, dest) -> tone
   *   set({freq, mode, beat, wave, vol, breathHz})   mode: pure | binaural | monaural | isochronic | breath
   *                                        wave: sine | triangle | square | sawtooth
   *   on(bool), isOn()
   * Older callers pass {freq, beat, vol} with no mode: beat > 0 then means binaural.
   */
  function hold(p, t) {                                    // freeze a parameter where it is now, so a new fade starts from there
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else { var v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); }
  }
  function createTone(ctx, dest) {
    var master = ctx.createGain(); master.gain.value = 0; master.connect(dest);
    var BREATH_FLOOR = 0.32;                               // the quietest point of a breath, 10 dB under the peak
    var BREATH_HZ = 0.1;                                   // six breaths a minute
    var cfg = { freq: 528, mode: 'pure', beat: 10, wave: 'sine', vol: 0.5, breathHz: BREATH_HZ }, playing = false, wasOn = false, n = null, built = '';
    var WAVE_GAIN = { sine: 1, triangle: 1.15, square: 0.5, sawtooth: 0.6 };
    function ear(f) { return f < 60 ? 2.2 : f < 120 ? 1.7 : f < 250 ? 1.3 : f < 1200 ? 1 : f < 3000 ? 0.75 : 0.5; }   // rough equal loudness
    function level() { return cfg.vol * cfg.vol * 0.42 * ear(cfg.freq) * (WAVE_GAIN[cfg.wave] || 1); }
    function left() { return Math.max(1, cfg.freq - cfg.beat / 2); }
    function right() { return cfg.freq + cfg.beat / 2; }
    function kill() {
      var old = n; if (!old) return; n = null;
      old.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(function () { old.all.forEach(function (x) { try { if (x.stop) x.stop(); } catch (e) {} try { x.disconnect(); } catch (e) {} }); }, 900);
    }
    function build() {
      kill();
      var all = [], bus = ctx.createGain(), mg = ctx.createChannelMerger(2), o = {};
      bus.gain.value = 0; mg.connect(bus); bus.connect(master); all.push(bus, mg);
      function osc(f, type) { var x = ctx.createOscillator(); x.type = type || cfg.wave; x.frequency.value = f; x.start(); all.push(x); return x; }
      if (cfg.mode === 'binaural') {
        o.l = osc(left()); o.r = osc(right()); o.l.connect(mg, 0, 0); o.r.connect(mg, 0, 1);
      } else if (cfg.mode === 'monaural') {
        var s = ctx.createGain(); s.gain.value = 0.5; all.push(s);
        o.l = osc(left()); o.r = osc(right()); o.l.connect(s); o.r.connect(s); s.connect(mg, 0, 0); s.connect(mg, 0, 1);
      } else {
        var g = ctx.createGain(); all.push(g);
        o.l = osc(cfg.freq); o.l.connect(g); g.connect(mg, 0, 0); g.connect(mg, 0, 1);
        if (cfg.mode === 'breath') {                      // slow swell: 5 s up, 5 s down
          // The ear hears loudness in decibels, so the swell is a raised cosine in decibels, from 10 dB
          // down up to full and back. It never reaches silence: a low tone that drops under what a phone
          // speaker can play leaves a dead gap and then seems to jump back in. A plain sine on the gain
          // rises too fast out of its trough for the same reason.
          var bs = ctx.createWaveShaper(), bc = new Float32Array(1025), bi;
          for (bi = 0; bi < 1025; bi++) bc[bi] = Math.pow(BREATH_FLOOR, 1 - bi / 1024);
          bs.curve = bc; g.gain.value = 0;
          o.lfo = ctx.createOscillator(); o.lfo.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, -1]), new Float32Array([0, 0])));
          o.lfo.frequency.value = cfg.breathHz; o.lfo.start(); o.lfo.connect(bs); bs.connect(g.gain); all.push(o.lfo, bs);
        }
        if (cfg.mode === 'isochronic') {                  // gate the tone with a soft-edged pulse so it does not click
          var sh = ctx.createWaveShaper(), c = new Float32Array(257), i;
          for (i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 5) * 0.5;
          sh.curve = c; g.gain.value = 0.5;
          o.lfo = osc(cfg.beat, 'sine'); o.lfo.connect(sh); sh.connect(g.gain); all.push(sh);
        }
      }
      bus.gain.setTargetAtTime(1, ctx.currentTime, 0.15);
      n = { bus: bus, all: all, o: o }; built = cfg.mode + '|' + cfg.wave;
    }
    function push() {
      var t = ctx.currentTime;
      hold(master.gain, t);
      if (playing && !wasOn) master.gain.linearRampToValueAtTime(level(), t + 0.9);        // fade in: an even ramp, no lurch at the start
      else master.gain.setTargetAtTime(playing ? level() : 0, t, playing ? 0.1 : 0.3);    // volume slider, or fade out
      wasOn = playing;
      if (!playing) return;
      if (!n || built !== cfg.mode + '|' + cfg.wave) { build(); return; }
      if (cfg.mode === 'binaural' || cfg.mode === 'monaural') {
        n.o.l.frequency.setTargetAtTime(left(), t, 0.1); n.o.r.frequency.setTargetAtTime(right(), t, 0.1);
      } else {
        n.o.l.frequency.setTargetAtTime(cfg.freq, t, 0.1);   // glide to the new pitch
        if (n.o.lfo) n.o.lfo.frequency.setTargetAtTime(cfg.mode === 'breath' ? cfg.breathHz : cfg.beat, t, 0.03);
      }
    }
    return {
      set: function (c) {
        if (c.freq > 0) cfg.freq = c.freq;
        if (c.vol >= 0) cfg.vol = c.vol;
        if (c.wave && WAVE_GAIN[c.wave]) cfg.wave = c.wave;
        if (c.mode) cfg.mode = c.mode; else if (c.beat !== undefined) cfg.mode = c.beat > 0 ? 'binaural' : 'pure';
        if (c.beat > 0) cfg.beat = c.beat;
        if (c.breathHz > 0) cfg.breathHz = c.breathHz;          // breath pace, set by a practice; 0.1 = 6 a minute
        push();
      },
      on: function (b) {
        playing = !!b; push();
        if (!playing) setTimeout(function () { if (!playing) kill(); }, 1800);
      },
      isOn: function () { return playing; }
    };
  }

  /* ------------------------------------------------------------------ 5b. CHANT ACCOMPANIMENT */

  /*
   * createChant(ctx, dest) -> chant
   *   The sound that goes under a recitation: a tanpura style drone on Sa and Pa, and a pulse.
   *   set({sa, drone, droneVol, bpm, cycle, tick, tickVol, target})
   *     drone     true: four plucked strings, Pa below, Sa, Sa, low Sa, round and round
   *     bpm       pulse beats a minute; 0 = no pulse
   *     cycle     beats in one cycle. Beat 1 of a cycle is the sam, a brighter stroke.
   *               One cycle is one unit of the practice: a half line, a shloka, one mantra.
   *     tick      'taal' (manjira on sam, wood between) | 'bell' (a soft ting each cycle) | 'none' (silent, still counts)
   *     target    cycles to count before the closing bell. 0 = keep going.
   *   on(bool), count(), reset(n)
   *   oncycle(n)  called as each cycle begins, in time with the sound. onend() when the target is reached.
   * The pulse is scheduled two seconds ahead, so it keeps time when a phone throttles a hidden tab.
   */
  function createChant(ctx, dest) {
    var master = ctx.createGain(); master.gain.value = 0; master.connect(dest);
    var cfg = { sa: 138.59, drone: true, droneVol: 0.5, bpm: 0, cycle: 1, tick: 'bell', tickVol: 0.5, target: 0 };
    var on = false, timer = 0, nextPluck = 0, pluckI = 0, nextBeat = 0, beatI = 0, cycles = 0, ended = false, epoch = 0, api;
    var AHEAD = 2.0, PLUCK_GAP = 1.15;
    var STRINGS = [0.75, 1, 1, 0.5];                        // Pa below Sa, Sa, Sa, Sa an octave down
    var noise = (function () {
      var n = Math.floor(ctx.sampleRate * 0.3), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return b;
    })();
    function env(g, t, peak, a, dec) {
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
    function pluck(t, f) {                                  // a bright buzzing string that mellows as it rings, like a jawari bridge
      var g = ctx.createGain(), lp = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator(), end = t + 5;
      a.type = b.type = 'sawtooth'; a.frequency.value = f; b.frequency.value = f * 1.0016;
      lp.type = 'lowpass'; lp.Q.value = 2.5;
      lp.frequency.setValueAtTime(Math.min(4200, f * 22), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 3), t + 3.5);
      env(g, t, 0.5 * cfg.droneVol * cfg.droneVol * (f < 90 ? 1.5 : 1), 0.012, 4.6);
      a.connect(lp); b.connect(lp); lp.connect(g); g.connect(master);
      a.start(t); b.start(t); a.stop(end); b.stop(end);
      setTimeout(function () { try { g.disconnect(); } catch (e) {} }, (end - ctx.currentTime) * 1000 + 300);
    }
    function ping(t, f, peak, dec) {                        // one metal partial
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; env(g, t, peak, 0.004, dec);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dec + 0.1);
    }
    function hiss(t, peak, dec, hp) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp; env(g, t, peak, 0.002, dec);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dec + 0.05);
    }
    function stroke(t, sam) {
      var v = cfg.tickVol * cfg.tickVol;
      if (cfg.tick === 'taal') {
        if (sam) { ping(t, 2793, 0.25 * v, 0.9); ping(t, 4186, 0.14 * v, 0.6); hiss(t, 0.12 * v, 0.25, 6000); }   // manjira
        else { ping(t, 820, 0.35 * v, 0.06); hiss(t, 0.06 * v, 0.03, 2500); }                                       // wood block
      } else if (cfg.tick === 'bell' && sam) {
        var f = cfg.sa * 8; while (f > 2400) f /= 2;
        ping(t, f, 0.22 * v, 1.6); ping(t, f * 2.76, 0.08 * v, 0.8);
      }
    }
    function endBell(t) {                                   // a singing bowl tuned to Sa
      var f = cfg.sa * 2; while (f < 260) f *= 2;
      ping(t, f, 0.3, 7); ping(t, f * 2.71, 0.11, 4.5); ping(t, f * 5.15, 0.05, 2.5);
    }
    function later(t, fn) { setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000)); }
    function run() {
      if (!on) return;
      var horizon = ctx.currentTime + AHEAD;
      if (cfg.drone) {
        if (nextPluck < ctx.currentTime) nextPluck = ctx.currentTime + 0.05;
        while (nextPluck < horizon) { pluck(nextPluck, cfg.sa * STRINGS[pluckI % 4]); pluckI++; nextPluck += PLUCK_GAP * (pluckI % 4 ? 1 : 1.5); }
      }
      if (cfg.bpm > 0 && !ended) {
        if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.1;
        while (nextBeat < horizon && !ended) {
          var sam = beatI % cfg.cycle === 0, t = nextBeat;
          if (sam) {
            if (cfg.target && cycles >= cfg.target) {
              ended = true; endBell(t);
              (function (ep) { later(t, function () { if (on && ep === epoch && api.onend) try { api.onend(); } catch (e) {} }); })(epoch);
              break;
            }
            cycles++;
            (function (n, ep) { later(t, function () { if (on && ep === epoch && api.oncycle) try { api.oncycle(n); } catch (e) {} }); })(cycles, epoch);
          }
          stroke(t, sam); beatI++; nextBeat += 60 / cfg.bpm;
        }
      }
    }
    function lvl() { master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, on ? 0.35 : 0.3); }
    api = {
      oncycle: null, onend: null,
      set: function (c) {
        var restart = (c.bpm !== undefined && c.bpm !== cfg.bpm) || (c.cycle !== undefined && c.cycle !== cfg.cycle);
        Object.keys(c).forEach(function (k) { if (c[k] !== undefined) cfg[k] = c[k]; });
        if (cfg.cycle < 1) cfg.cycle = 1;
        if (restart) beatI = 0;                           // the next stroke is a sam; strokes already scheduled still play
      },
      on: function (b) {
        if (b === on) return; on = !!b; lvl();
        clearInterval(timer); timer = 0;
        if (on) { nextPluck = nextBeat = 0; beatI = 0; run(); timer = setInterval(run, 250); }
      },
      isOn: function () { return on; },
      count: function () { return cycles; },
      reset: function (n) { cycles = n || 0; ended = false; beatI = 0; epoch++; }
    };
    return api;
  }

  /* ------------------------------------------------------------------ 6. OUTPUT AND KEEP-ALIVE */

  function output(ctx) {
    var c = ctx.createDynamicsCompressor();
    c.threshold.value = -3; c.knee.value = 0; c.ratio.value = 20; c.attack.value = 0.003; c.release.value = 0.25;
    c.connect(ctx.destination); return c;
  }

  function keepAlive() {                                   // ten seconds of silence, looped
    var sr = 8000, n = sr * 10, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    function str(o, s) { for (var i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
    for (var i = 44; i < b.length; i++) b[i] = 128;
    var a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    a.loop = true; a.preload = 'auto'; return a;
  }

  /* ------------------------------------------------------------------ 7. EXPORT */

  var solf = LIBRARY[1].items.map(function (i) { return [i[0], i[1]]; });
  window.NaadSound = {
    GROUPS: GROUPS, SCENES: SCENES, LIBRARY: LIBRARY, SHASTRA: SHASTRA, TYPES: TYPES, SHAPES: SHAPES, GUIDE: GUIDE,
    info: info, band: function (hz) { return band(hz)[2]; },
    // two short lists kept for older callers
    SOLF: [[136.1, 'Om']].concat(solf.slice(0, 4), [[432, 'Calm tuning']], solf.slice(4)),
    WAVES: [[2, 'Delta', 'Deep rest'], [6, 'Theta', 'Meditation'], [10, 'Alpha', 'Calm focus'], [14, 'Low beta', 'Study'], [18, 'Beta', 'Alert'], [40, 'Gamma', 'Intense focus']],
    create: create, createTone: createTone, createChant: createChant, output: output, keepAlive: keepAlive
  };
})();
