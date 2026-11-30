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
      how: 'Works on a speaker. Some people find the pulsing tiring, so start with 10 minutes. ' + BEAT_HOW }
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
      n.g.gain.cancelScheduledValues(ctx.currentTime); n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
      setTimeout(function () { try { n.src.stop(); } catch (e) {} n.all.forEach(function (x) { try { x.disconnect(); } catch (e) {} }); }, 1000);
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
   *   set({freq, mode, beat, wave, vol})   mode: pure | binaural | monaural | isochronic
   *                                        wave: sine | triangle | square | sawtooth
   *   on(bool), isOn()
   * Older callers pass {freq, beat, vol} with no mode: beat > 0 then means binaural.
   */
  function createTone(ctx, dest) {
    var master = ctx.createGain(); master.gain.value = 0; master.connect(dest);
    var cfg = { freq: 528, mode: 'pure', beat: 10, wave: 'sine', vol: 0.5 }, playing = false, n = null, built = '';
    var WAVE_GAIN = { sine: 1, triangle: 1.15, square: 0.5, sawtooth: 0.6 };
    function ear(f) { return f < 60 ? 2.2 : f < 120 ? 1.7 : f < 250 ? 1.3 : f < 1200 ? 1 : f < 3000 ? 0.75 : 0.5; }   // rough equal loudness
    function level() { return cfg.vol * cfg.vol * 0.42 * ear(cfg.freq) * (WAVE_GAIN[cfg.wave] || 1); }
    function left() { return Math.max(1, cfg.freq - cfg.beat / 2); }
    function right() { return cfg.freq + cfg.beat / 2; }
    function kill() {
      var old = n; if (!old) return; n = null;
      old.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      setTimeout(function () { old.all.forEach(function (x) { try { if (x.stop) x.stop(); } catch (e) {} try { x.disconnect(); } catch (e) {} }); }, 300);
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
        if (cfg.mode === 'isochronic') {                  // gate the tone with a soft-edged pulse so it does not click
          var sh = ctx.createWaveShaper(), c = new Float32Array(257), i;
          for (i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 5) * 0.5;
          sh.curve = c; g.gain.value = 0.5;
          o.lfo = osc(cfg.beat, 'sine'); o.lfo.connect(sh); sh.connect(g.gain); all.push(sh);
        }
      }
      bus.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
      n = { bus: bus, all: all, o: o }; built = cfg.mode + '|' + cfg.wave;
    }
    function push() {
      var t = ctx.currentTime;
      master.gain.setTargetAtTime(playing ? level() : 0, t, 0.08);
      if (!playing) return;
      if (!n || built !== cfg.mode + '|' + cfg.wave) { build(); return; }
      if (cfg.mode === 'binaural' || cfg.mode === 'monaural') {
        n.o.l.frequency.setTargetAtTime(left(), t, 0.03); n.o.r.frequency.setTargetAtTime(right(), t, 0.03);
      } else {
        n.o.l.frequency.setTargetAtTime(cfg.freq, t, 0.03);
        if (n.o.lfo) n.o.lfo.frequency.setTargetAtTime(cfg.beat, t, 0.03);
      }
    }
    return {
      set: function (c) {
        if (c.freq > 0) cfg.freq = c.freq;
        if (c.vol >= 0) cfg.vol = c.vol;
        if (c.wave && WAVE_GAIN[c.wave]) cfg.wave = c.wave;
        if (c.mode) cfg.mode = c.mode; else if (c.beat !== undefined) cfg.mode = c.beat > 0 ? 'binaural' : 'pure';
        if (c.beat > 0) cfg.beat = c.beat;
        push();
      },
      on: function (b) {
        playing = !!b; push();
        if (!playing) setTimeout(function () { if (!playing) kill(); }, 500);
      },
      isOn: function () { return playing; }
    };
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
    GROUPS: GROUPS, SCENES: SCENES, LIBRARY: LIBRARY, TYPES: TYPES, SHAPES: SHAPES, GUIDE: GUIDE,
    info: info, band: function (hz) { return band(hz)[2]; },
    // two short lists kept for older callers
    SOLF: [[136.1, 'Om']].concat(solf.slice(0, 4), [[432, 'Calm tuning']], solf.slice(4)),
    WAVES: [[2, 'Delta', 'Deep rest'], [6, 'Theta', 'Meditation'], [10, 'Alpha', 'Calm focus'], [14, 'Low beta', 'Study'], [18, 'Beta', 'Alert'], [40, 'Gamma', 'Intense focus']],
    create: create, createTone: createTone, output: output, keepAlive: keepAlive
  };
})();
