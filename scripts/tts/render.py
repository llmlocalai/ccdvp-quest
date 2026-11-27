"""Render narration for each objective: one Kokoro clip per line, joined with short gaps.
Writes public/audio/<id>.mp3 and public/audio/<id>.json {"starts": [...], "dur": n}.
Usage: python3 scripts/tts/render.py [ids...]   (default: all objectives missing audio)"""
import json, sys, os, glob, subprocess, hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'public', 'audio')
VOICE, SR, GAP, LEAD = 'af_heart', 24000, 0.42, 0.35
os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.path.join(HERE, 'kokoro-v1.0.onnx'), os.path.join(HERE, 'voices-v1.0.bin'))

def clean(t):
    return t.replace('`', '').replace('**', '').replace('*', '')

def render(path):
    o = json.load(open(path))
    oid, lines = o['id'], o['narration']
    sig = hashlib.sha1(json.dumps(lines).encode()).hexdigest()[:12]
    meta = os.path.join(OUT, f'{oid}.json')
    if os.path.exists(meta) and json.load(open(meta)).get('sig') == sig and '--force' not in sys.argv:
        print('skip', oid); return
    parts, starts, t = [np.zeros(int(SR * LEAD), dtype=np.float32)], [], LEAD
    for ln in lines:
        s, sr = k.create(clean(ln), voice=VOICE, speed=1.0, lang='en-us')
        starts.append(round(t, 3))
        parts.append(s.astype(np.float32)); t += len(s) / sr
        parts.append(np.zeros(int(SR * GAP), dtype=np.float32)); t += GAP
    audio = np.concatenate(parts)
    wav = f'/tmp/{oid}.wav'; sf.write(wav, audio, SR)
    mp3 = os.path.join(OUT, f'{oid}.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '64k', mp3], check=True)
    json.dump({'starts': starts, 'dur': round(t, 2), 'sig': sig, 'voice': VOICE}, open(meta, 'w'))
    print('done', oid, f'{t:.0f}s', len(lines), 'lines')

ids = [a for a in sys.argv[1:] if not a.startswith('--')]
files = sorted(glob.glob(os.path.join(ROOT, 'content', 'objectives', '*.json')))
for f in files:
    if ids and os.path.basename(f)[:-5] not in ids: continue
    render(f)
