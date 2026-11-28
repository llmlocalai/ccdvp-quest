"""Render the English overview book: one MP3 per chapter, one timing entry per paragraph.
Writes public/audio/book/<id>.mp3 and .json {starts, dur, sig}."""
import json, sys, os, glob, subprocess, hashlib, re
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'public', 'audio', 'book'); os.makedirs(OUT, exist_ok=True)
VOICE, SR = 'af_heart', 24000
k = Kokoro(os.path.join(HERE, 'kokoro-v1.0.onnx'), os.path.join(HERE, 'voices-v1.0.bin'))
SAY = [('ITPM', 'I T P M'), ('OTPM', 'O T P M'), ('TTFT', 'T T F T'), ('SLOs', 'S L Os'), ('SLO', 'S L O'), ('SLI', 'S L I'), ('MCP', 'M C P'), ('PDFs', 'P D Fs'), ('SDK', 'S D K'),
       ('API', 'A P I'), ('JSON', 'jason'), ('CVN 79', 'C V N seventy nine'), ('CI', 'C I'), ('_', ' '), ('SKILL.md', 'skill dot M D'), ('e.g.', 'for example')]
def speak(t):
    t = t.replace('`', '').replace('**', '')
    for a, b in SAY: t = t.replace(a, b)
    return t
ids = [a for a in sys.argv[1:] if not a.startswith('--')]
for f in sorted(glob.glob(os.path.join(ROOT, 'content', 'book', '*.json'))):
    b = json.load(open(f))
    if ids and b['id'] not in ids: continue
    paras = [p['en'] for p in b['paras']]
    sig = hashlib.sha1((VOICE + json.dumps(paras)).encode()).hexdigest()[:12]
    meta = os.path.join(OUT, f"{b['id']}.json")
    if os.path.exists(meta) and json.load(open(meta)).get('sig') == sig and '--force' not in sys.argv: continue
    parts, starts, t = [np.zeros(int(SR * 0.4), dtype=np.float32)], [], 0.4
    for i, p in enumerate(b['paras']):
        starts.append(round(t, 3))
        for sent in [s for s in re.split(r'(?<=[.!?])\s+', speak(p['en'])) if s.strip()]:
            s, sr = k.create(sent, voice=VOICE, speed=1.0, lang='en-us')
            parts.append(s.astype(np.float32)); t += len(s) / sr
            parts.append(np.zeros(int(SR * 0.18), dtype=np.float32)); t += 0.18
        gap = 1.1 if p.get('h') else 0.55
        parts.append(np.zeros(int(SR * gap), dtype=np.float32)); t += gap
    wav = f"/tmp/book-{b['id']}.wav"; sf.write(wav, np.concatenate(parts), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '48k', os.path.join(OUT, f"{b['id']}.mp3")], check=True)
    os.remove(wav)
    json.dump({'starts': starts, 'dur': round(t, 2), 'sig': sig, 'voice': VOICE}, open(meta, 'w'))
    print('done', b['id'], f'{t/60:.1f} min', flush=True)
