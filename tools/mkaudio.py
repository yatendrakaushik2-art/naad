"""Build the ambience loops for Naad and Dhyan from openly licensed recordings.

For every sound: decode, cut a stretch, cross-fade its tail into its head so the
loop has no seam, level it to a common loudness, and encode as Ogg Opus.
Run:  python3 -I mkaudio.py <blanket sounds dir> <moodist sounds dir> <out dir>
"""
import subprocess, sys, os, numpy as np
B, M, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 48000

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)

def loopify(x, want, fade, skip=0.5):
    """Return `want` seconds whose end runs straight into its start."""
    X = int(fade * SR); s = int(skip * SR)
    L = min(int(want * SR), len(x) - s - X)
    if L < X * 2:                       # very short file: use all of it
        s = 0; X = min(X, len(x) // 8); L = len(x) - X
    seg = x[s:s + L + X]; out = seg[:L].copy()
    t = np.linspace(0, 1, X)[:, None]
    out[:X] = seg[L:L + X] * np.cos(t * np.pi / 2) + seg[:X] * np.sin(t * np.pi / 2)
    return out

def loudness(x):
    """Gated block RMS in dBFS, so sparse sounds (a clock, a bell) are not over-boosted."""
    n = int(0.4 * SR); m = x.mean(axis=1)
    blocks = np.array([np.sqrt(np.mean(m[i:i + n] ** 2)) for i in range(0, max(1, len(m) - n), n // 2)])
    blocks = blocks[blocks > 0]
    gate = blocks.max() * 10 ** (-20 / 20)
    return 20 * np.log10(np.sqrt(np.mean(blocks[blocks >= gate] ** 2)))

def level(x, target):
    """Bring the sound to the target loudness. Stray peaks are rounded off, not allowed to hold the level down."""
    g = 10 ** ((target - loudness(x)) / 20)
    peak = np.abs(x).max() * g
    if peak > 3.0: g *= 3.0 / peak      # never round off more than about 10 dB
    y = x * g; T = 0.5; a = np.abs(y); over = a > T
    y[over] = np.sign(y[over]) * (T + (0.97 - T) * np.tanh((a[over] - T) / (0.97 - T)))
    return y

def whole(x, tail=0.4):
    """Keep a single struck sound as it is: the hit stays sharp, only the last moment is faded."""
    y = x.copy(); n = int(tail * SR); y[-n:] *= np.linspace(1, 0, n)[:, None]
    return y

def tick_trim(x):
    """Cut a ticking sound to a whole number of ticks so the rhythm survives the loop."""
    env = np.abs(x.mean(axis=1)); k = SR // 200
    e = env[:len(env) // k * k].reshape(-1, k).mean(axis=1); e = e - e.mean()
    ac = np.correlate(e, e, 'full')[len(e) - 1:]
    lo, hi = 60, 400                    # 0.3 s to 2 s
    p = (lo + int(np.argmax(ac[lo:hi]))) * k
    first = int(np.argmax(env[:p] if p < len(env) else env))
    start = max(0, first - int(0.02 * SR))
    n = (len(x) - start) // p
    return x[start:start + n * p], p / SR

def save(x, name, mono_ok=True):
    mono = mono_ok and np.corrcoef(x[:, 0], x[:, 1])[0, 1] > 0.995
    y = x.mean(axis=1, keepdims=True) if mono else x
    wav = os.path.join(OUT, name + '.f32')
    y.astype(np.float32).tofile(wav)
    dst = os.path.join(OUT, name + '.opus')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1' if mono else '2', '-i', wav,
                    '-c:a', 'libopus', '-b:a', '40k' if mono else '64k', '-vbr', 'on', dst], check=True)
    os.remove(wav)
    print('%-10s %6.1fs %s %5.0f KB  loud %6.1f dB  peak %.2f' % (name, len(y) / SR, 'mono  ' if mono else 'stereo',
          os.path.getsize(dst) / 1024, loudness(x), np.abs(x).max()))

b = lambda n: os.path.join(B, n + '.ogg')
m = lambda n: os.path.join(M, n + '.mp3')
T = -25.0
# id, source, seconds wanted, cross-fade seconds
PLAN = [
 ('rain', b('rain'), 80, 3), ('heavyrain', m('rain/heavy-rain'), 30, 2), ('window', m('rain/rain-on-window'), 40, 2),
 ('tent', m('rain/rain-on-tent'), 70, 3),
 ('river', b('stream'), 80, 3), ('ocean', b('waves'), 90, 4), ('waterfall', m('nature/waterfall'), 30, 2),
 ('morning', b('birds'), 90, 3), ('night', b('summer-night'), 60, 2), ('jungle', m('nature/jungle'), 90, 3),
 ('wind', m('nature/wind'), 80, 4), ('trees', m('nature/wind-in-trees'), 60, 3), ('fire', b('fireplace'), 24, 1),
 ('frogs', m('animals/frog'), 70, 2), ('village', m('places/night-village'), 80, 3),
 ('cafe', m('places/cafe'), 90, 3), ('library', m('places/library'), 80, 3), ('temple', m('places/temple'), 85, 3),
 ('city', m('urban/busy-street'), 80, 3),
 ('train', m('transport/train'), 29, 2.5), ('intrain', m('transport/inside-a-train'), 62, 2),
 ('plane', m('transport/airplane'), 56, 3), ('boat', b('boat'), 38, 2),
 ('fan', m('things/ceiling-fan'), 15, 0.4), ('chimes', m('things/wind-chimes'), 78, 3),
 ('keyboard', m('things/keyboard'), 12, 0.2),
 ('purr', m('animals/cat-purring'), 36, 1),
]
for name, src, want, fade in PLAN:
    x = load(src)
    print('  src %-28s %.1fs' % (os.path.basename(src), len(x) / SR), end='  ')
    save(level(loopify(x, want, fade), T), name)

# Thunderstorm: thunder claps over a bed of steady rain
th = load(m('rain/thunder')); rn = load(b('rain'))
print('  thunder src %.1fs' % (len(th) / SR))
n = min(len(th), int(96 * SR)); rn = rn[int(20 * SR):int(20 * SR) + n]
mix = level(th[:n], T) + level(rn, T - 7)
save(level(loopify(mix, 90, 4), T), 'storm')

save(level(whole(load(m('things/singing-bowl'))), T), 'bowl')

# Clock: keep the tick even across the loop
ck, period = tick_trim(load(m('things/clock')))
print('  clock tick every %.3f s, %d ticks' % (period, round(len(ck) / SR / period)))
save(level(ck, T - 4), 'clock')
