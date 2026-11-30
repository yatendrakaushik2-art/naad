/*
 * sounds.js: ambient sound engine shared by Dhyan (timer) and Naad (tone generator).
 * The same file lives in both repositories. Change it in one, copy it to the other.
 *
 * Every sound is synthesised in the browser with the Web Audio API. There are no
 * audio files, so the apps stay tiny, work offline and carry no licensing baggage.
 * The price is realism: these are good masking sounds, not field recordings.
 *
 * Public API (window.NaadSound):
 *   SCENES                 [{id, name}]  the sounds, in display order
 *   SOLF, WAVES            tone presets (frequency, name) and brainwave beats (rate, name, use)
 *   output(ctx)            a limiter wired to the speakers. Connect everything to this
 *   create(ctx, dest)      the ambience mixer: {set(id, level 0..1), level(id), active(), stopAll()}
 *   createTone(ctx, dest)  a steady tone or binaural beat: {set({freq, beat, vol}), on(bool), isOn()}
 *   keepAlive()            a silent looping <audio>. Playing it keeps sound going with the screen off
 *
 * How a scene is built
 *   Steady parts are looping noise buffers (white, pink, brown) shaped by filters and
 *   slow oscillators (LFOs). Events (a raindrop, a bird, thunder) are short one-shot nodes
 *   scheduled a second or so ahead on the audio clock by k.every(), so they stay in time
 *   even when the browser throttles timers in the background.
 *   To add a sound: add a line to SCENES, a builder to BUILD and a loudness trim to TRIM.
 */
(function (root) {
  'use strict';

  var SCENES = [
    { id: 'rain', name: 'Rain' }, { id: 'storm', name: 'Thunderstorm' }, { id: 'river', name: 'River' },
    { id: 'ocean', name: 'Ocean waves' }, { id: 'waterfall', name: 'Waterfall' }, { id: 'wind', name: 'Wind' },
    { id: 'morning', name: 'Early morning' }, { id: 'night', name: 'Late night' }, { id: 'jungle', name: 'Jungle' },
    { id: 'cafe', name: 'Cafe' }, { id: 'fire', name: 'Fireplace' }, { id: 'fan', name: 'Fan' }, { id: 'train', name: 'Train' },
    { id: 'brown', name: 'Brown noise' }, { id: 'pink', name: 'Pink noise' }, { id: 'white', name: 'White noise' }
  ];
  var SOLF = [[136.1, 'Om'], [174, 'Ease'], [285, 'Restore'], [396, 'Release'], [417, 'Change'], [432, 'Calm tuning'],
    [528, 'Renewal'], [639, 'Connection'], [741, 'Clarity'], [852, 'Intuition'], [963, 'Stillness']];
  var WAVES = [[2, 'Delta', 'Deep rest'], [6, 'Theta', 'Meditation'], [10, 'Alpha', 'Calm focus'],
    [14, 'Low beta', 'Study'], [18, 'Beta', 'Alert'], [40, 'Gamma', 'Intense focus']];

  /* Loudness trims, set by measurement so every scene sits at a similar level at the same slider position. */
  var TRIM = { rain: 1.8, storm: 0.9, river: 1.65, ocean: 1.4, waterfall: 1.1, wind: 1.7, morning: 3.5, night: 2.4,
    jungle: 2.4, cafe: 1.8, fire: 1.5, fan: 1.1, train: 1.0, brown: 1.0, pink: 1.0, white: 0.7 };

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ------------------------------------------------------------------ helpers handed to each scene */
  function kit(ctx, out, buf) {
    var k = { ctx: ctx, out: out, buf: buf, nodes: [], streams: [] };
    k.g = function (v) { var g = ctx.createGain(); g.gain.value = v; return g; };
    k.f = function (type, freq, q) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (q != null) b.Q.value = q; return b; };
    k.pan = function (v) { if (!ctx.createStereoPanner) return k.g(1); var p = ctx.createStereoPanner(); p.pan.value = v; return p; };
    k.n = function (type) { var s = ctx.createBufferSource(); s.buffer = buf(type); s.loop = true; s.start(0, Math.random() * 8); k.nodes.push(s); return s; };
    k.osc = function (type, freq) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); k.nodes.push(o); return o; };
    k.lfo = function (rate, depth, param) { var o = k.osc('sine', rate), g = k.g(depth); o.connect(g); g.connect(param); return o; };
    k.chain = function () { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; };
    /* fn(t) schedules whatever happens at audio time t and returns the seconds until its next turn */
    k.every = function (fn, first) { k.streams.push({ next: ctx.currentTime + (first == null ? Math.random() : first), fn: fn }); };
    /* a short burst of filtered noise: a raindrop, a crackle, a wheel on a rail joint */
    k.burst = function (t, o) {
      var s = ctx.createBufferSource(), fl = k.f(o.ftype || 'bandpass', o.f, o.q == null ? 1 : o.q), g = k.g(0), p = k.pan(o.pan || 0), a = o.attack || 0.002;
      s.buffer = buf(o.type || 'white'); s.connect(fl); fl.connect(g); g.connect(p); p.connect(out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      s.start(t, Math.random() * 8, o.dur + 0.05);
    };
    /* a short pitched note that can glide: o.f is [start, end] or [start, middle, end] in hertz */
    k.ping = function (t, o) {
      var os = ctx.createOscillator(), g = k.g(0), p = k.pan(o.pan || 0), a = o.attack || 0.008, f = o.f, last = g;
      os.type = o.type || 'sine'; os.frequency.setValueAtTime(f[0], t);
      if (f.length === 3) { os.frequency.exponentialRampToValueAtTime(f[1], t + o.dur * 0.5); os.frequency.exponentialRampToValueAtTime(f[2], t + o.dur); }
      else if (f.length === 2) os.frequency.exponentialRampToValueAtTime(f[1], t + o.dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      os.connect(g);
      if (o.am) { var tr = k.g(0.5), m = ctx.createOscillator(), md = k.g(0.5); m.frequency.value = o.am; m.connect(md); md.connect(tr.gain); g.connect(tr); last = tr; m.start(t); m.stop(t + o.dur + 0.05); }
      last.connect(p); p.connect(out); os.start(t); os.stop(t + o.dur + 0.05);
    };
    return k;
  }

  /* ------------------------------------------------------------------ creatures and events */
  function tweet(k, t, pan, vol) { var n = 2 + Math.floor(Math.random() * 3), f = rnd(2600, 4400); for (var i = 0; i < n; i++) k.ping(t + i * 0.16, { f: [f, f * 1.45, f * 0.9], dur: 0.11, peak: vol, pan: pan }); }
  function trill(k, t, pan, vol) { var f = rnd(4200, 6000), n = 8 + Math.floor(Math.random() * 8); for (var i = 0; i < n; i++) k.ping(t + i * 0.045, { f: [f, f * 1.12], dur: 0.035, peak: vol * 0.8, pan: pan }); }
  function koel(k, t, pan, vol) { var n = 3 + Math.floor(Math.random() * 3), f = 650; for (var i = 0; i < n; i++) { k.ping(t + i * 0.55, { f: [f, f * 1.9], dur: 0.36, peak: vol, pan: pan, attack: 0.06 }); f *= 1.06; } }
  function chirps(k, t, pan, vol) { var n = 4 + Math.floor(Math.random() * 5), a = t; for (var i = 0; i < n; i++) { k.ping(a, { f: [rnd(5800, 7300), 5200], dur: 0.03, peak: vol * 0.7, pan: pan }); a += rnd(0.07, 0.12); } }
  function whistle(k, t, pan, vol) { k.ping(t, { f: [rnd(2300, 2900), rnd(1100, 1500)], dur: 0.5, peak: vol, pan: pan, attack: 0.05 }); }
  function whoop(k, t, pan, vol) { var n = 2 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) k.ping(t + i * 0.42, { f: [480, 1150], dur: 0.3, peak: vol, pan: pan, attack: 0.04 }); }
  function owl(k, t, pan, vol) { [0, 0.75, 1.05].forEach(function (o, i) { k.ping(t + o, { f: [340, 318], dur: i ? 0.28 : 0.5, peak: vol, pan: pan, attack: 0.08 }); }); }
  function frog(k, t, pan, vol) { for (var i = 0; i < 2; i++) k.ping(t + i * 0.22, { f: [520, 640], dur: 0.13, peak: vol, pan: pan, am: 48, type: 'triangle' }); }
  function drops(k, t, count, loud) { for (var i = 0; i < count; i++) k.burst(t + Math.random() * 0.33, { dur: rnd(0.02, 0.06), f: rnd(1500, 6500), q: rnd(6, 14), peak: rnd(0.03, loud), pan: rnd(-1, 1) }); }
  function cricket(k, f, rate, pan, vol) {
    var o = k.osc('sine', f), g = k.g(0), p = k.pan(pan); k.chain(o, g, p, k.out);
    k.every(function (t) { for (var i = 0; i < 3; i++) { var a = t + i * 0.022; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + 0.004); g.gain.linearRampToValueAtTime(0, a + 0.016); } return rnd(0.9, 1.1) / rate; });
  }
  function thunder(k, t, amt) {
    var pn = rnd(-0.6, 0.6), d = rnd(5, 9), ctx = k.ctx, s = ctx.createBufferSource(), lp = k.f('lowpass', 220), g = k.g(0), p = k.pan(pn), tt = t + 0.12, lv = 1.7 * amt;
    k.burst(t, { ftype: 'highpass', f: 900, q: 0.7, dur: 0.2, peak: 0.3 * amt, pan: pn, attack: 0.005 });      // the crack
    s.buffer = k.buf('brown'); k.chain(s, lp, g, p, k.out);                                                    // the rumble that rolls away
    lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(70, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, tt);
    for (var i = 0; i < 5; i++) { tt += d / 6; lv *= rnd(0.45, 0.9); g.gain.linearRampToValueAtTime(lv * (i % 2 ? 1.5 : 0.7), tt); }
    g.gain.linearRampToValueAtTime(0, t + d); s.start(t, Math.random() * 3, d + 0.2);
  }

  /* ------------------------------------------------------------------ the scenes */
  var BUILD = {
    white: function (k) { k.n('white').connect(k.out); },
    pink: function (k) { k.n('pink').connect(k.out); },
    brown: function (k) { k.n('brown').connect(k.out); },

    rain: function (k) {
      k.chain(k.n('pink'), k.f('highpass', 450), k.f('lowpass', 9000), k.g(0.55), k.out);                     // the sheet of rain
      var h = k.g(0.16); k.chain(k.n('white'), k.f('bandpass', 5200, 0.6), h, k.out); k.lfo(0.13, 0.05, h.gain);   // fine hiss that comes and goes
      k.chain(k.n('brown'), k.f('bandpass', 260, 0.5), k.g(0.5), k.out);                                      // low patter on the ground
      k.every(function (t) { drops(k, t, 5, 0.15); return 0.33; });
    },
    storm: function (k) {
      k.chain(k.n('pink'), k.f('highpass', 300), k.f('lowpass', 7000), k.g(0.7), k.out);
      var h = k.g(0.2); k.chain(k.n('white'), k.f('bandpass', 4200, 0.5), h, k.out); k.lfo(0.09, 0.08, h.gain);
      k.chain(k.n('brown'), k.f('lowpass', 400), k.g(0.7), k.out);
      k.every(function (t) { drops(k, t, 7, 0.18); return 0.33; });
      k.every(function (t) { thunder(k, t + 0.2, rnd(0.4, 1)); return rnd(9, 28); }, 3);
    },
    river: function (k) {
      k.chain(k.n('brown'), k.f('lowpass', 500), k.g(0.5), k.out);                                            // the body of the water
      [500, 900, 1400, 2100, 3200].forEach(function (fc) {                                                    // gurgle: resonances that wander
        var b = k.f('bandpass', fc, rnd(3, 5)), g = k.g(rnd(0.12, 0.2));
        k.chain(k.n('white'), b, g, k.out); k.lfo(rnd(0.3, 1.1), fc * 0.25, b.frequency); k.lfo(rnd(1.5, 4), 0.06, g.gain);
      });
      k.chain(k.n('pink'), k.f('highpass', 2000), k.g(0.12), k.out);
    },
    ocean: function (k) {
      var lp = k.f('lowpass', 1200), g = k.g(0.36); k.chain(k.n('pink'), lp, g, k.out);                         // the wave: swells and opens up
      k.lfo(0.083, 800, lp.frequency); k.lfo(0.083, 0.24, g.gain); k.lfo(0.11, 0.08, g.gain);
      var foam = k.g(0.05); k.chain(k.n('white'), k.f('highpass', 3000), foam, k.out); k.lfo(0.083, 0.045, foam.gain);
      k.chain(k.n('brown'), k.f('lowpass', 200), k.g(0.5), k.out);                                            // the sea behind it
    },
    waterfall: function (k) {
      k.chain(k.n('white'), k.f('lowpass', 4500), k.g(0.5), k.out);
      k.chain(k.n('brown'), k.g(0.8), k.out);
      k.chain(k.n('pink'), k.f('highpass', 1000), k.g(0.3), k.out);
    },
    wind: function (k) {
      var b = k.f('bandpass', 500, 1.2), g = k.g(0.6); k.chain(k.n('pink'), b, g, k.out);
      k.lfo(0.07, 250, b.frequency); k.lfo(0.19, 120, b.frequency); k.lfo(0.11, 0.3, g.gain);
      var w = k.f('bandpass', 1400, 18), wg = k.g(0.05); k.chain(k.n('white'), w, wg, k.out);                   // a thin whistle round a corner
      k.lfo(0.05, 400, w.frequency); k.lfo(0.13, 0.04, wg.gain);
      k.chain(k.n('brown'), k.f('lowpass', 150), k.g(0.5), k.out);
    },
    morning: function (k) {
      var g = k.g(0.12); k.chain(k.n('pink'), k.f('bandpass', 600, 0.6), g, k.out); k.lfo(0.1, 0.05, g.gain);    // a light breeze
      var calls = [tweet, tweet, trill, chirps, chirps, koel];
      k.every(function (t) { calls[Math.floor(Math.random() * calls.length)](k, t, rnd(-0.9, 0.9), rnd(0.02, 0.07)); return rnd(0.35, 1.5); });
      k.every(function (t) { koel(k, t, rnd(-0.5, 0.5), 0.035); return rnd(12, 30); }, 5);
    },
    night: function (k) {
      k.chain(k.n('brown'), k.f('lowpass', 400), k.g(0.3), k.out);                                             // still night air
      k.chain(k.n('pink'), k.f('bandpass', 2500, 0.7), k.g(0.02), k.out);
      cricket(k, 4300, 1.9, -0.6, 0.03); cricket(k, 4650, 2.3, 0.5, 0.022); cricket(k, 4900, 1.6, 0.1, 0.016);
      k.every(function (t) { owl(k, t, rnd(-0.7, 0.7), rnd(0.03, 0.06)); return rnd(18, 45); }, 6);
    },
    jungle: function (k) {
      k.chain(k.n('pink'), k.f('bandpass', 1200, 0.5), k.g(0.12), k.out);
      k.chain(k.n('brown'), k.f('lowpass', 300), k.g(0.3), k.out);
      var c = k.g(0.03); k.chain(k.n('white'), k.f('bandpass', 6500, 9), c, k.out); k.lfo(70, 0.03, c.gain); k.lfo(0.12, 0.015, c.gain);   // cicadas
      var i2 = k.g(0.025); k.chain(k.n('white'), k.f('bandpass', 4200, 12), i2, k.out); k.lfo(23, 0.025, i2.gain);                        // other insects
      var calls = [whistle, whoop, tweet, trill, chirps, whoop];
      k.every(function (t) { calls[Math.floor(Math.random() * calls.length)](k, t, rnd(-0.9, 0.9), rnd(0.02, 0.06)); return rnd(0.5, 2.2); });
      k.every(function (t) { frog(k, t, rnd(-0.8, 0.8), rnd(0.02, 0.04)); return rnd(1.5, 6); });
      k.every(function (t) { drops(k, t, 1, 0.08); return rnd(0.3, 1.2); });
    },
    cafe: function (k) {
      k.chain(k.n('brown'), k.f('lowpass', 300), k.g(0.3), k.out);                                             // the room
      for (var i = 0; i < 7; i++) {                                                                            // voices: noise shaped like speech, rising and falling in syllables
        var v = k.g(0), f1 = k.f('bandpass', rnd(320, 740), 2.5), f2 = k.f('bandpass', rnd(1100, 2400), 3.5), s = k.n('pink'), m = k.g(0.6), p = k.pan(rnd(-0.8, 0.8));
        s.connect(f1); s.connect(f2); f1.connect(v); f2.connect(m); m.connect(v); v.connect(p); p.connect(k.out);
        k.lfo(rnd(2.2, 5.4), 0.5, v.gain); k.lfo(rnd(0.17, 0.57), 0.5, v.gain); k.lfo(rnd(0.6, 1.8), 140, f1.frequency); k.lfo(rnd(0.5, 1.5), 320, f2.frequency);
      }
      k.every(function (t) { var f = rnd(2500, 4200), pn = rnd(-0.8, 0.8); k.ping(t, { f: [f], dur: 0.22, peak: 0.02, pan: pn }); k.ping(t, { f: [f * 2.7], dur: 0.12, peak: 0.008, pan: pn }); return rnd(2, 7); });   // cups
      k.every(function (t) { k.burst(t, { ftype: 'highpass', f: 4000, q: 0.7, dur: 1.6, peak: 0.02, attack: 0.3, pan: 0.6 }); return rnd(25, 50); }, 12);                                     // the steam wand
    },
    fire: function (k) {
      var r = k.g(0.6); k.chain(k.n('brown'), k.f('lowpass', 400), r, k.out); k.lfo(0.3, 0.15, r.gain);          // the roar
      k.chain(k.n('pink'), k.f('highpass', 3000), k.g(0.05), k.out);
      k.every(function (t) {                                                                                  // crackle and the odd snap
        for (var i = 0; i < 3; i++) k.burst(t + Math.random() * 0.33, { dur: rnd(0.004, 0.02), f: rnd(1200, 5000), q: rnd(1, 3), peak: 0.7 * Math.pow(Math.random(), 3) + 0.05, pan: rnd(-0.6, 0.6), attack: 0.001 });
        if (Math.random() < 0.12) k.ping(t, { f: [110, 70], dur: 0.08, peak: 0.25 });
        return 0.33;
      });
    },
    fan: function (k) {
      k.chain(k.n('brown'), k.f('lowpass', 900), k.g(0.9), k.out);
      var b = k.g(0.35); k.chain(k.n('pink'), k.f('bandpass', 220, 2), b, k.out); k.lfo(11, 0.08, b.gain);       // the blades
      k.chain(k.osc('sine', 100), k.g(0.015), k.out); k.chain(k.osc('sine', 200), k.g(0.008), k.out);           // motor hum
    },
    train: function (k) {
      var r = k.g(1); k.chain(k.n('brown'), k.f('lowpass', 220), r, k.out); k.lfo(0.5, 0.1, r.gain);
      k.chain(k.n('pink'), k.f('bandpass', 900, 0.8), k.g(0.12), k.out);
      k.every(function (t) {                                                                                  // wheels over rail joints: clack-clack ... clack-clack
        [0, 0.17, 0.62, 0.79].forEach(function (o, i) { var soft = i > 1 ? 0.6 : 1; k.burst(t + o, { dur: 0.03, f: 700, q: 2, peak: 0.3 * soft }); k.ping(t + o, { f: [80, 60], dur: 0.08, peak: 0.35 * soft }); });
        return 1.25;
      });
    }
  };
  /* ------------------------------------------------------------------ the mixer */
  function create(ctx, dest) {
    var bufs = {}, live = {}, timer = null;

    /* ten seconds of noise per colour, made once, with its end cross-faded into its start so the loop is seamless */
    function buf(type) {
      if (bufs[type]) return bufs[type];
      var sr = ctx.sampleRate, len = sr * 10, fade = Math.floor(sr * 0.5), b = ctx.createBuffer(2, len, sr);
      for (var ch = 0; ch < 2; ch++) {
        var raw = new Float32Array(len + fade), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0, i, w;
        for (i = 0; i < raw.length; i++) {
          w = Math.random() * 2 - 1;
          if (type === 'white') raw[i] = w * 0.35;
          else if (type === 'pink') {
            b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
            b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
            raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09; b6 = w * 0.115926;
          } else { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3; }
        }
        var d = b.getChannelData(ch); d.set(raw.subarray(0, len));
        for (i = 0; i < fade; i++) { var q = i / fade; d[i] = raw[i] * Math.sqrt(q) + raw[len + i] * Math.sqrt(1 - q); }
      }
      bufs[type] = b; return b;
    }
    /* one clock for every scene: look a little ahead on the audio timeline and schedule what falls inside */
    function pump() {
      var now = ctx.currentTime;
      Object.keys(live).forEach(function (id) {
        live[id].streams.forEach(function (st) {
          var guard = 0;
          while (st.next < now + 1.2 && guard++ < 40) { var at = Math.max(st.next, now + 0.05); st.next = at + Math.max(0.02, st.fn(at)); }
        });
      });
    }
    function build(id) {
      var out = ctx.createGain(); out.gain.value = 0; out.connect(dest);
      var k = kit(ctx, out, buf); BUILD[id](k);
      if (!timer) timer = setInterval(pump, 400);
      return { gain: out, nodes: k.nodes, streams: k.streams, level: 0 };
    }
    function drop(id) {
      var L = live[id]; if (!L) return; delete live[id];
      L.gain.gain.cancelScheduledValues(ctx.currentTime); L.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(function () { L.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); try { L.gain.disconnect(); } catch (e) {} }, 1000);
      if (!Object.keys(live).length) { clearInterval(timer); timer = null; }
    }
    return {
      /* level 0 switches a sound off, anything above fades it to that level */
      set: function (id, level) {
        if (!BUILD[id]) return; level = Math.max(0, Math.min(1, level));
        if (level <= 0) { drop(id); return; }
        var L = live[id] || (live[id] = build(id)); L.level = level;
        L.gain.gain.setTargetAtTime(level * level * (TRIM[id] || 1), ctx.currentTime, 0.25); pump();
      },
      level: function (id) { return live[id] ? live[id].level : 0; },
      active: function () { return Object.keys(live); },
      stopAll: function () { Object.keys(live).forEach(drop); }
    };
  }

  /* ------------------------------------------------------------------ a steady tone, or a binaural beat when beat > 0 */
  function earComp(f) { return f < 200 ? Math.min(1.5, Math.pow(200 / f, 0.4)) : f > 1000 ? Math.max(0.25, Math.pow(1000 / f, 0.5)) : 1; }
  function createTone(ctx, dest) {
    var g = ctx.createGain(), merge = ctx.createChannelMerger(2), L = ctx.createOscillator(), R = ctx.createOscillator(), on = false, st = { freq: 528, beat: 0, vol: 0.5 };
    g.gain.value = 0; g.connect(dest); merge.connect(g); L.connect(merge, 0, 0); R.connect(merge, 0, 1); L.start(); R.start();
    function apply() {
      var t = ctx.currentTime, h = st.beat / 2;
      L.frequency.setTargetAtTime(Math.max(0.1, st.freq - h), t, 0.03); R.frequency.setTargetAtTime(st.freq + h, t, 0.03);
      g.gain.setTargetAtTime(on ? st.vol * st.vol * 0.5 * earComp(st.freq) : 0, t, 0.08);
    }
    return { set: function (o) { for (var key in o) st[key] = o[key]; apply(); }, on: function (v) { on = !!v; apply(); }, isOn: function () { return on; } };
  }

  /* a limiter in front of the speakers: only acts if several sounds together would clip */
  function output(ctx) {
    var lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.25;
    lim.connect(ctx.destination); return lim;
  }
  /* a silent looping track: while it plays, mobile browsers keep the page's audio alive with the screen off */
  function keepAlive() {
    var sr = 8000, n = sr * 10, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    function w(o, s) { for (var i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true);
    v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    var a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; return a;
  }

  root.NaadSound = { SCENES: SCENES, SOLF: SOLF, WAVES: WAVES, TRIM: TRIM, create: create, createTone: createTone, output: output, keepAlive: keepAlive };
})(window);
