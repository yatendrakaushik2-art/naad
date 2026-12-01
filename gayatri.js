/*
 * gayatri.js: the Gayatri mantra of Naad, arranged for voices.
 *
 * What it gives the page (window.NaadGayatri):
 *   LINES               the four lines for the screen: { text, mean }
 *   MIX                 the mixing desk: one level for each layer. Change a number, reload, listen.
 *   TAIL                seconds the hall rings on after a stop. Keep the AudioContext awake that long.
 *   create(ctx, dest)   -> { on(bool), write(until), online, oncount }
 *
 * The arrangement, from the front of the room to the back:
 *   tanpura   four plucked strings (Pa, Sa, Sa, low Sa), a little to the left and right
 *   men       three voices on Sa, with a little breath in them. They chant the three Vedic accents and
 *             shape the vowel of every syllable
 *   women     three voices an octave above, softer and further away
 *   bowl      one soft singing bowl on Sa as each mantra begins
 *   halo      five quiet overtones of Sa that rise in the breath between two mantras
 *   hall      one long warm reverb that all of them share
 *
 * Rules the code keeps:
 *   - Nothing jumps. Every pitch, level and vowel change is a glide.
 *   - The hall is fed mostly by Sa. The low and high accents go in at a seventh of the level, so what rings on
 *     after a line is the home note and not a blur of three neighbouring notes.
 *   - A whole mantra is written onto the audio clock ahead of time, so it keeps time when the phone
 *     throttles the page.
 *   - Self contained. It needs nothing from sounds.js, so it can be dropped into Dhyan as it is.
 *
 * The voices are vowels only. No code here says a consonant: a stop is a short dip in level, and the
 * ear fills in the rest from the text on screen. It is a guide to recite with, not a recording of a priest.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ 1. THE SCORE */

  var SA = 138.59;                                         // C sharp. The men sing here, the women an octave above.
  var CENTS = { L: -203.91, M: 0, H: 111.73 };             // anudatta 8/9 of Sa, udatta on Sa, svarita 16/15 of Sa
  var BEAT = 0.5, GAP = 1.0, BREATH = 3.0, LEAD = 1.6;     // seconds: a short syllable, between lines, between mantras, before the first Om
  var PLUCK = 1.2;                                         // seconds from one tanpura string to the next
  var STRINGS = [[0.75, -0.35], [1, 0.2], [1, -0.12], [0.5, 0.3]];   // [ratio to Sa, left or right]: Pa, Sa, Sa, low Sa
  var AIR = 0.43;                                          // breath mixed into every voice. 0 = none (a purer, more organ-like tone)
  var SIDE = 0.15;                                         // how much of an accent that is not on Sa reaches the hall
  var TAIL = 5;

  /* The mixing desk. Each number is that layer's level. hall is the level of the reverb as a whole. */
  var MIX = { tanpura: 0.11, men: 0.2, women: 0.05, bowl: 0.04, halo: 0.85, hall: 0.75 };

  /* The Gayatri (Rigveda 3.62.10) with Om and the vyahritis. The pitches follow the printed accented text:
       ॐ भूर्भुवः॒ स्वः॑ । तत्स॑वि॒तुर्वरे᳚ण्यं॒ भर्गो॑ दे॒वस्य॑ धीमहि । धियो॒ यो नः॑ प्रचो॒दया᳚त् ॥
     The screen shows the plain text. The accent marks look odd to a reader who does not use them.
     A syllable is [pitch, beats, vowel, onset]:
       pitch   L, M, H as above. R is the long svarita: it begins on Sa and rises to H.
       beats   1 short, 1.5 long. Om is held for 5.
       vowel   a A i u e o. 'om' is a, o, m in turn (the three sounds of Om). 'am' is a closing to a hum.
       onset   0 the line begins here, 1 a soft consonant (v y r m n h), 2 a stop or a hiss (t d bh dh g p c s)
     lift is how full the line is sung: the second line is the peak, the third turns inward. */
  var LINES = [
    { text: 'ॐ भूर्भुवः स्वः', mean: 'Om. Earth, sky and heaven.', lift: 1,
      syl: [['M', 5, 'om', 0], ['M', 1.5, 'u', 2], ['M', 1, 'u', 2], ['L', 1.5, 'a', 1], ['H', 2, 'a', 2]] },
    { text: 'तत्सवितुर्वरेण्यं', mean: 'That light of the Sun, most worthy of love,', lift: 1.07,
      syl: [['M', 1, 'a', 0], ['H', 1, 'a', 2], ['L', 1, 'i', 1], ['M', 1.5, 'u', 2], ['M', 1, 'a', 1], ['R', 2, 'e', 1], ['L', 1.5, 'am', 1]] },
    { text: 'भर्गो देवस्य धीमहि', mean: 'the radiance of the divine, we hold within.', lift: 0.9,
      syl: [['M', 1.5, 'a', 0], ['H', 1.5, 'o', 2], ['L', 1.5, 'e', 2], ['M', 1, 'a', 1], ['H', 1, 'a', 2], ['M', 1.5, 'i', 2], ['M', 1, 'a', 1], ['M', 1.5, 'i', 1]] },
    { text: 'धियो यो नः प्रचोदयात्', mean: 'May it awaken our minds.', lift: 1,
      syl: [['M', 1, 'i', 0], ['L', 1.5, 'o', 1], ['M', 1.5, 'o', 1], ['H', 1.5, 'a', 1], ['M', 1, 'a', 2], ['L', 1.5, 'o', 2], ['M', 1, 'a', 2], ['R', 2.5, 'A', 1]] }
  ];

  /* ------------------------------------------------------------------ 2. THE VOICES ON PAPER */

  /* A vowel is three formants: where each sits in Hz, and how loud each is in the finished sound next to the first.
     These are a man's. A woman's sit 16 percent higher. */
  var VOWEL = {
    a: [[620, 1180, 2500], [1, 0.50, 0.08]],               // अ
    A: [[700, 1100, 2550], [1, 0.56, 0.08]],               // आ
    i: [[280, 2050, 2800], [1, 0.10, 0.08]],               // इ ई
    u: [[320, 720, 2400], [1, 0.18, 0.012]],               // उ ऊ
    e: [[410, 1850, 2550], [1, 0.18, 0.10]],               // ए
    o: [[430, 800, 2450], [1, 0.35, 0.03]],                // ओ
    m: [[260, 1000, 2300], [1, 0.03, 0.01]]                // the hum that closes Om and वरेण्यं
  };

  /* A section of the choir.
       f0      its Sa as a multiple of SA        scale   how much higher its formants sit
       air     how much of the breath it takes  dry, wet  how much goes straight to the ear and how much to the hall
       q       sharpness of the three formants   treble  level of the upper two formants (under 1 = darker)
       voices  [detune cents, vibrato Hz, vibrato cents, drift Hz, drift cents, delay s, left or right]
     No two voices share a number, so they never lock into one flat tone. */
  var MEN = { f0: 1, scale: 1, q: [3.4, 8, 10], treble: 0.75, air: 1, dry: 0.85, wet: 0.6,
    voices: [[-8, 4.9, 3, 0.11, 6, 0, -0.3], [1, 5.4, 3, 0.17, 5, 0.013, 0.05], [9, 5.8, 3, 0.23, 6, 0.024, 0.32]] };
  var WOMEN = { f0: 2, scale: 1.16, q: [2.6, 6, 8], treble: 0.6, air: 0.7, dry: 0.5, wet: 1,
    voices: [[-7, 5.1, 5, 0.13, 6, 0.008, -0.6], [0, 5.6, 5, 0.19, 5, 0.019, 0.1], [8, 6.0, 5, 0.29, 6, 0.03, 0.6]] };

  /* The halo: [harmonic of Sa, peak level, left or right, seconds for one swell]. 4, 6, 8, 12 are Sa and Pa.
     10 is the tanpura's own soft major third. The swells never line up, so the glow never repeats. */
  var HALO = [[4, 0.060, -0.5, 11], [6, 0.048, 0.45, 17], [8, 0.032, 0.15, 13], [10, 0.018, -0.25, 23], [12, 0.014, 0.6, 19]];

  /* The bowl: [partial as a multiple of Sa x 2, level, seconds to fade, Hz between its two halves].
     Each partial is two tones a fraction of a hertz apart, one in each ear. That is the slow turning of a real bowl. */
  var BOWL = [[1, 1, 6.5, 0.45], [2.76, 0.32, 4, 0.8], [5.2, 0.1, 2.4, 1.3]];

  /* How loud a pure tone of f Hz seems. This is the square root of the A curve: halfway between a flat meter
     and the ear at a very quiet level. With the full A curve the low vowels (u, i) came out 6 dB too loud on earphones. */
  function ear(f) {
    var f2 = f * f;
    return Math.sqrt(1.2589 * 148693636 * f2 * f2 / ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636)));
  }

  /*
   * voicing(spec) -> { f0, table, trim }
   *   table[vowel]         { f: three formant frequencies, g: three filter gains } for this section
   *   trim[vowel][pitch]   the level that makes this vowel on this pitch seem as loud as अ on Sa.
   * A formant filter only passes the harmonics that fall inside it, so an open mouth on one pitch can come out
   * twice as loud as a closed one on the next. The trim is worked out from the same filter maths the browser
   * runs, and takes out most of that difference. Without it some syllables boom and others vanish.
   */
  function voicing(spec) {
    var f0 = SA * spec.f0, table = {}, trim = {};
    Object.keys(VOWEL).forEach(function (name) {
      var v = VOWEL[name], f = [], g = [], k;
      for (k = 0; k < 3; k++) {
        f[k] = v[0][k] * spec.scale;
        if (k === 0) f[k] = Math.max(f[k], f0 * 1.08);     // the first formant cannot sit under the note itself
        // The throat's harmonics fall as 1/n, so a formant at F hears 1/F as much: multiply by F to undo it.
        // Neighbouring formants get opposite signs. With the same sign they cancel between their peaks.
        g[k] = v[1][k] * (k ? spec.treble : 1) * f[k] / 500 * (k === 1 ? -1 : 1);
      }
      table[name] = { f: f, g: g };
    });
    function loud(v, cents) {
      var note = f0 * Math.pow(2, cents / 1200), sum = 0, n, k, f, x, a, b, den, re, im, amp;
      for (n = 1; n * note < 5200; n++) {
        f = n * note; re = 0; im = 0;
        for (k = 0; k < 3; k++) {                          // the band-pass response a^2 + jab over a^2 + b^2
          x = f / v.f[k]; a = x / spec.q[k]; b = 1 - x * x; den = a * a + b * b;
          re += v.g[k] * a * a / den; im += v.g[k] * a * b / den;
        }
        amp = Math.sqrt(re * re + im * im) / n * ear(f); sum += amp * amp;
      }
      return Math.sqrt(sum);
    }
    var ref = loud(table.a, 0);
    Object.keys(table).forEach(function (name) {
      trim[name] = {};
      ['L', 'M', 'H'].forEach(function (p) {
        trim[name][p] = Math.min(2.5, Math.pow(ref / loud(table[name], CENTS[p]), 0.85)) * (name === 'm' ? 0.8 : 1);
      });
    });
    return { f0: f0, table: table, trim: trim };
  }

  /* ------------------------------------------------------------------ 3. THE ROOM AND THE PLAYERS */

  /*
   * create(ctx, dest) -> gayatri
   *   on(bool)       start, or stop. A stop fades the players in under a second and lets the hall ring out.
   *   write(until)   write everything due before `until` (seconds on the audio clock). The timer calls it.
   *                  An offline render calls it once with the full length.
   *   online(i)      called as line i of LINES begins.      oncount(n)   called as mantra n begins.
   */
  function create(ctx, dest) {
    var hall = null, hiss = null, cur = null, timer = 0, AHEAD = 3, api;
    var men = voicing(MEN), women = voicing(WOMEN);

    function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
    function panner(p) { if (!ctx.createStereoPanner) return gain(1); var n = ctx.createStereoPanner(); n.pan.value = p; return n; }
    function hold(p, t) {                                  // freeze a parameter where it is now, so a fade starts from there
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
      else { var v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); }
    }
    function bus(s, dry, wet) {                            // one layer's way out: so much straight to the ear, so much to the hall
      var b = gain(1), d = gain(dry), w = gain(wet);
      b.connect(d); d.connect(s.dry); b.connect(w); w.connect(s.wet); return b;
    }
    function slow(p) { try { p.automationRate = 'k-rate'; } catch (e) {} }   // this value moves slowly: work it out once per block, not per sample
    function lfo(s, hz, depth) {
      var o = ctx.createOscillator(), g = gain(depth);
      o.frequency.value = hz; o.connect(g); o.start(); s.live.push(o); return g;
    }
    function dice(seed) {                                  // the same run of "random" numbers every time, so the hall is the same hall on every visit
      return function () {
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function ui(s, t, fn) {                                // run fn when the sound written for time t reaches the ear
      setTimeout(function () { if (cur === s) fn(); }, Math.max(0, (t - ctx.currentTime + (ctx.outputLatency || 0)) * 1000));
    }

    /* The hall: 3.4 seconds of shaped noise used as the echo of a large stone room.
       It opens over a tenth of a second, so there is no slap. The low and middle ring for about four seconds
       and the top dies in under two: that is what makes a big room sound warm and not hissy.
       The noise stops at 3.4 s, where the ring is already 50 dB down. A longer one costs the phone more and sounds the same.
       Each ear gets its own noise, which is what makes the room feel wide. */
    function impulse() {
      var sr = ctx.sampleRate, n = Math.floor(sr * 3.4), pre = Math.floor(sr * 0.03), fade = Math.floor(sr * 0.4), buf = ctx.createBuffer(2, n, sr);
      var kHp = 1 - Math.exp(-2 * Math.PI * 150 / sr), kLo = 1 - Math.exp(-2 * Math.PI * 450 / sr), kHi = 1 - Math.exp(-2 * Math.PI * 2600 / sr);
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch), rnd = dice(108 + ch), hp = 0, lo = 0, hi = 0, sum = 0, i, t, w, open, norm;
        for (i = pre; i < n; i++) {
          t = (i - pre) / sr; w = rnd() * 2 - 1;
          hp += kHp * (w - hp); lo += kLo * (w - lo); hi += kHi * (w - hi);
          open = t < 0.1 ? (t / 0.1) * (t / 0.1) : 1;
          d[i] = open * ((lo - hp) * Math.exp(-6.91 * t / 4.4) + (hi - lo) * Math.exp(-6.91 * t / 3.8) + (w - hi) * 0.7 * Math.exp(-6.91 * t / 1.7));
          if (i > n - fade) d[i] *= (n - i) / fade;
          sum += d[i] * d[i];
        }
        norm = 1 / Math.sqrt(sum);                         // unit energy: what goes in comes out about as loud
        for (i = pre; i < n; i++) d[i] *= norm;
      }
      return buf;
    }
    function buildHall() {
      var input = gain(1), conv = ctx.createConvolver(), out = gain(MIX.hall);
      conv.normalize = false; conv.buffer = impulse();
      input.connect(conv); conv.connect(out); out.connect(dest);
      return input;
    }

    /* The raw sound of a throat: harmonics that fall as 1/n and fade out above 4 kHz.
       Each voice gets its own phases above the second harmonic. The ear hears the same tone, but the three
       voices no longer stack their peaks, so the choir is smoother and leaves more headroom. */
    function voiceWave(f0, seed) {
      var n = Math.floor(5600 / f0), re = new Float32Array(n + 1), im = new Float32Array(n + 1), rnd = dice(seed), k, x, a, ph;
      for (k = 1; k <= n; k++) {
        x = k * f0 / 4200; a = 1 / (k * (1 + x * x * x * x)); ph = k < 3 ? 0 : rnd() * 2 * Math.PI;
        re[k] = a * Math.sin(ph); im[k] = a * Math.cos(ph);
      }
      return ctx.createPeriodicWave(re, im, { disableNormalization: true });
    }

    /* Breath: three seconds of hiss on a loop. It goes through the same mouth as the voices, so it is heard
       as the air in a sung vowel, mostly around 2 to 3 kHz. Without it the choir sounds like an organ. */
    function breath(s) {
      var src = ctx.createBufferSource(), g = gain(AIR), n, ch, d, rnd, i;
      if (!hiss) {
        n = Math.floor(ctx.sampleRate * 3); hiss = ctx.createBuffer(2, n, ctx.sampleRate);
        for (ch = 0; ch < 2; ch++) { d = hiss.getChannelData(ch); rnd = dice(31 + ch); for (i = 0; i < n; i++) d[i] = rnd() * 2 - 1; }
      }
      src.buffer = hiss; src.loop = true; src.connect(g); src.start(); s.live.push(src);
      return g;
    }

    /* One section of the choir: its voices, then three formant filters side by side, then one level (vca).
       send is the part of it that goes to the hall. The score moves the formants, the level and the send. */
    function section(s, spec, v, level) {
      var sum = gain(1), vca = gain(0), send = gain(1), d = gain(spec.dry), w = gain(spec.wet), k;
      var sec = { F: [], A: [], vca: vca.gain, send: send.gain, table: v.table, trim: v.trim, level: level }, air = gain(spec.air);
      s.air.connect(air); air.connect(sum);
      spec.voices.forEach(function (p, n) {
        var o = ctx.createOscillator(), dl = ctx.createDelay(0.1), pn = panner(p[6]);
        o.setPeriodicWave(voiceWave(v.f0, 7 + 10 * spec.f0 + n)); o.frequency.value = v.f0; o.detune.value = p[0]; slow(o.detune);
        s.pitch.connect(o.detune); lfo(s, p[1], p[2]).connect(o.detune); lfo(s, p[3], p[4]).connect(o.detune);
        dl.delayTime.value = p[5]; o.connect(dl); dl.connect(pn); pn.connect(sum); o.start(); s.live.push(o);
      });
      for (k = 0; k < 3; k++) {
        var f = ctx.createBiquadFilter(), a = gain(v.table.A.g[k]);
        f.type = 'bandpass'; f.Q.value = spec.q[k]; f.frequency.value = v.table.A.f[k];
        try { f.frequency.automationRate = 'k-rate'; } catch (e) {}     // a mouth moves slowly: once per block is enough
        sum.connect(f); f.connect(a); a.connect(vca); sec.F.push(f.frequency); sec.A.push(a.gain);
      }
      vca.connect(d); d.connect(s.dry); vca.connect(send); send.connect(w); w.connect(s.wet);
      return sec;
    }
    function vowel(sec, name, t, tau) {                    // move the mouth to a vowel
      var v = sec.table[name];
      for (var k = 0; k < 3; k++) { sec.F[k].setTargetAtTime(v.f[k], t, tau); sec.A[k].setTargetAtTime(v.g[k], t, tau); }
    }

    function halo(s) {
      var out = gain(0), b = bus(s, 0.25, 1);
      HALO.forEach(function (h, n) {
        var o = ctx.createOscillator(), level = h[1] * MIX.halo * 0.42, g = gain(level), pn = panner(h[2]);
        o.frequency.value = SA * h[0]; slow(o.detune);
        lfo(s, 0.07 + 0.03 * n, 4).connect(o.detune);       // a few cents of slow drift, so the hall shimmers on it as a real room does
        lfo(s, 1 / h[3], level).connect(g.gain);            // the swell: from silence up to twice the resting level and back
        o.connect(g); g.connect(pn); pn.connect(out); o.start(); s.live.push(o);
      });
      out.connect(b);
      return out.gain;
    }

    function pluck(s, t, st) {                             // one tanpura string
      var f = SA * st[0], peak = MIX.tanpura * (f < 90 ? 1.2 : 1), end = t + 7;
      var a = ctx.createOscillator(), b = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = gain(0), pn = panner(st[1]);
      a.type = b.type = 'sawtooth'; a.frequency.value = f; b.frequency.value = f * 1.0016;
      lp.type = 'lowpass'; lp.Q.value = 2.2;
      lp.frequency.setValueAtTime(f * 5, t);
      lp.frequency.exponentialRampToValueAtTime(Math.min(3200, f * 16), t + 0.4);     // the jawari bridge opens the tone just after the pluck
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 3), t + 3.8);       // then the string mellows as it rings
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(peak, t, 0.014);
      g.gain.setTargetAtTime(0, t + 0.06, 1.05); g.gain.setTargetAtTime(0, end - 0.7, 0.12);
      a.connect(lp); b.connect(lp); lp.connect(g); g.connect(pn); pn.connect(s.strings);
      a.start(t); b.start(t); a.stop(end); b.stop(end);
    }

    function bowl(s, t) {                                  // a singing bowl on Sa, struck with a soft mallet
      BOWL.forEach(function (p) {
        [-1, 1].forEach(function (side) {
          var o = ctx.createOscillator(), g = gain(0), pn = panner(side * 0.5);
          o.frequency.value = SA * 2 * p[0] + side * p[3] / 2;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MIX.bowl * p[1] / 2, t + 0.035);
          g.gain.setTargetAtTime(0, t + 0.035, p[2] / 4.6);
          o.connect(g); g.connect(pn); pn.connect(s.bowl); o.start(t); o.stop(t + p[2] * 1.6);
        });
      });
    }

    /* Write one mantra onto the audio clock, beginning at t. Returns the time the next one may begin. */
    function mantra(s, t, count) {
      ui(s, t, function () { if (api.oncount) api.oncount(count); });
      bowl(s, t);
      s.halo.setTargetAtTime(0.3, t + 0.5, 1.5);           // the glow steps back as the voices come in
      LINES.forEach(function (line, li) {
        var n = line.syl.length;
        ui(s, t, function () { if (api.online) api.online(li); });
        line.syl.forEach(function (sy, i) {
          var d = sy[1] * BEAT, rise = sy[0] === 'R', p = rise ? 'M' : sy[0], v = sy[2], nx = line.syl[i + 1];
          var body = v === 'om' ? 'o' : v === 'am' ? 'a' : v, close = t + d * 0.6;
          var arc = line.lift * (v === 'om' ? 1.05 : 0.84 + 0.16 * Math.sin(Math.PI * (i + 0.5) / n));   // Om is sung full; each line swells a little toward its middle
          s.pitch.offset.setTargetAtTime(CENTS[p], t, 0.045);
          if (rise) s.pitch.offset.setTargetAtTime(CENTS.H, t + d * 0.35, 0.08);
          s.secs.forEach(function (sec) {
            var peak = sec.level * arc * sec.trim[body][p];
            if (sy[3] === 0) {                             // a line begins: set the mouth first, then breathe in
              vowel(sec, v === 'om' ? 'A' : body, t - 0.15, 0.03);
              sec.vca.setTargetAtTime(peak, t, v === 'om' ? 0.3 : 0.11);
            } else {
              vowel(sec, body, t, 0.04);
              sec.vca.setTargetAtTime(peak, t + (sy[3] === 2 ? 0.02 : 0), 0.045);
            }
            if (v === 'om') vowel(sec, 'o', t + 0.15, 0.2);
            if (v === 'om' || v === 'am') {                // close the lips into a hum
              vowel(sec, 'm', close, 0.14);
              sec.vca.setTargetAtTime(sec.level * arc * sec.trim.m[p], close, 0.14);
            }
            sec.send.setTargetAtTime(p === 'M' ? 1 : SIDE, t, 0.05);
            if (rise) sec.send.setTargetAtTime(SIDE, t + d * 0.35, 0.08);
            if (!nx) sec.vca.setTargetAtTime(0, t + d, 0.2);                           // the line dies away
            else if (nx[3] === 2) sec.vca.setTargetAtTime(peak * 0.2, t + d - 0.075, 0.028);   // a stop: nearly shut
            else sec.vca.setTargetAtTime(peak * 0.55, t + d - 0.05, 0.035);            // a soft consonant: a small dip
          });
          if (li === LINES.length - 1 && !nx) s.halo.setTargetAtTime(1, t, 1);         // the glow rises through the last note and the breath
          t += d;
        });
        t += li === LINES.length - 1 ? BREATH : GAP;
      });
      return t;
    }

    function write(until) {
      var s = cur, now = ctx.currentTime; if (!s) return;
      if (s.nextPluck < now) s.nextPluck = now + 0.05;
      while (s.nextPluck < until) {
        pluck(s, s.nextPluck, STRINGS[s.pluckI % 4]); s.pluckI++;
        s.nextPluck += PLUCK * (s.pluckI % 4 ? 1 : 1.5);   // a longer wait after the fourth string
      }
      if (s.nextMantra < now) s.nextMantra = now + 0.3;    // the page was held up: begin the next mantra cleanly
      while (s.nextMantra < until) s.nextMantra = mantra(s, s.nextMantra, ++s.n);
    }

    function start() {
      if (!hall) hall = buildHall();
      var t = ctx.currentTime, s = { live: [], n: 0, pluckI: 0, nextPluck: t + 0.1, nextMantra: t + LEAD };
      s.dry = gain(0); s.wet = gain(0); s.dry.connect(dest); s.wet.connect(hall);
      s.dry.gain.setTargetAtTime(1, t, 0.3); s.wet.gain.setTargetAtTime(1, t, 0.3);
      s.pitch = ctx.createConstantSource(); s.pitch.offset.value = 0; s.pitch.start(); s.live.push(s.pitch);
      s.strings = bus(s, 0.8, 0.4); s.bowl = bus(s, 0.45, 1); s.air = breath(s);
      s.secs = [section(s, MEN, men, MIX.men), section(s, WOMEN, women, MIX.women)];
      s.halo = halo(s);
      cur = s; write(t + AHEAD);
      timer = setInterval(function () { write(ctx.currentTime + AHEAD); }, 250);
    }
    function stop() {
      var s = cur, t = ctx.currentTime; cur = null; clearInterval(timer); timer = 0;
      hold(s.dry.gain, t); hold(s.wet.gain, t);
      s.dry.gain.setTargetAtTime(0, t, 0.3); s.wet.gain.setTargetAtTime(0, t, 0.3);    // the players fade; the hall rings on by itself
      setTimeout(function () {
        s.live.forEach(function (o) { try { o.stop(); } catch (e) {} try { o.disconnect(); } catch (e) {} });
        try { s.dry.disconnect(); s.wet.disconnect(); } catch (e) {}
      }, 2600);
    }

    api = {
      online: null, oncount: null,
      on: function (b) { b = !!b; if (b === !!cur) return; if (b) start(); else stop(); },
      write: write
    };
    return api;
  }

  /* ------------------------------------------------------------------ 4. EXPORT */

  window.NaadGayatri = {
    LINES: LINES.map(function (l) { return { text: l.text, mean: l.mean }; }),
    MIX: MIX, TAIL: TAIL, create: create
  };
})();
