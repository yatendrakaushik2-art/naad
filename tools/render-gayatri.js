/*
 * Renders the Gayatri offline through headless Chrome and writes a 16-bit stereo WAV at 48 kHz.
 * It runs the same gayatri.js the app runs, so what you measure is what the phone plays.
 *
 *   npm i playwright                (once. Or set CHROME=/path/to/chrome to use a browser that is already installed)
 *   node tools/render-gayatri.js out.wav [seconds] [mix] [stopAt]
 *
 *   seconds   length of the render. Default 60. One mantra takes 26.75 s and the first Om begins at 1.6 s.
 *   mix       JSON laid over NaadGayatri.MIX. '{"tanpura":0,"women":0,"bowl":0,"halo":0}' is the men alone. '-' for none.
 *   stopAt    the second at which to stop the piece, to check the fade and the ring of the hall.
 *
 * Loudness of the result:   ffmpeg -i out.wav -af ebur128 -f null -
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [out, dur = '60', mix = '-', stopAt = '0'] = process.argv.slice(2);
  if (!out) { console.error('usage: node tools/render-gayatri.js out.wav [seconds] [mix] [stopAt]'); process.exit(2); }
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto('about:blank');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'gayatri.js') });

  const b64 = await page.evaluate(async ({ dur, mix, stopAt }) => {
    const sr = 48000, off = new OfflineAudioContext(2, sr * dur, sr);
    if (mix) Object.assign(NaadGayatri.MIX, mix);
    const g = NaadGayatri.create(off, off.destination);
    g.on(true); g.write(dur);                              // write the whole piece at once: no timer is needed offline
    if (stopAt) off.suspend(stopAt).then(() => { g.on(false); off.resume(); });
    const buf = await off.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(L.length * 2);
    for (let i = 0; i < L.length; i++) {
      pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
    }
    const bytes = new Uint8Array(pcm.buffer); let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, { dur: +dur, mix: mix === '-' ? null : JSON.parse(mix), stopAt: +stopAt });
  await browser.close();

  const data = Buffer.from(b64, 'base64'), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);          // PCM, two channels
  head.writeUInt32LE(48000, 24); head.writeUInt32LE(48000 * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  fs.writeFileSync(out, Buffer.concat([head, data]));
  console.log('wrote ' + out + ' (' + dur + ' s)');
})().catch((e) => { console.error(e); process.exit(1); });
