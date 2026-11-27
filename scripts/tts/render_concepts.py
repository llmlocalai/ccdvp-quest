"""Render narration for concept reasoning chains.
Lines: title, plain, five chain steps, analogy. Writes public/audio/c/<id>.mp3 and .json {starts, dur, sig}.
Usage: python3 scripts/tts/render_concepts.py [chain files or ids...]  (default: all chains)"""
import json, sys, os, glob, subprocess, hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.environ.get('KOKORO_DIR') or os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('AUDIO_OUT') or os.path.join(ROOT, 'public', 'audio', 'c')
VOICE, SR, GAP, LEAD = 'af_heart', 24000, 0.5, 0.35
os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.path.join(HERE, 'kokoro-v1.0.onnx'), os.path.join(HERE, 'voices-v1.0.bin'))

titles = {}
def walk(n):
    titles[n['id']] = n['en']
    for c in n.get('children', []): walk(c)
walk(json.load(open(os.path.join(ROOT, 'content', 'knowledge-map.json')))['tree'])

LABELS = ['What you see.', 'What is really happening.', 'Why it matters.', 'The rule.', 'The trap.']

def speakable(t):
    t = t.replace('`', '').replace('**', '').replace('*', '')
    for a, b in [('_', ' '), ('ITPM', 'I T P M'), ('OTPM', 'O T P M'), ('RPM', 'R P M'), ('TTFT', 'T T F T'),
                 ('SLO', 'S L O'), ('SLI', 'S L I'), ('MCP', 'M C P'), ('ZDR', 'Z D R'), ('PII', 'P I I'),
                 ('API', 'A P I'), ('SDK', 'S D K'), ('GL ', 'G L '), ('CI ', 'C I '), ('1.25x', '1.25 times'),
                 ('2x', '2 times'), ('0.1x', '0.1 times'), ('0.05x', '0.05 times'), ('e.g.', 'for example')]:
        t = t.replace(a, b)
    return t

def lines_for(cid, c):
    title = titles.get(cid, cid).split(' ', 1)[1] if cid[0] in 'P' and cid[1:].isdigit() else titles.get(cid, cid)
    out = [f'{title}.', c['plain'][0]]
    for lab, step in zip(LABELS, c['chain']):
        out.append(f'{lab} {step[0]}')
    out.append(f'In your world. {c["analogy"][0]}')
    return out

def render(cid, c):
    lines = lines_for(cid, c)
    sig = hashlib.sha1((VOICE + json.dumps(lines)).encode()).hexdigest()[:12]
    meta = os.path.join(OUT, f'{cid}.json')
    if os.path.exists(meta) and json.load(open(meta)).get('sig') == sig and '--force' not in sys.argv:
        return
    parts, starts, t = [np.zeros(int(SR * LEAD), dtype=np.float32)], [], LEAD
    for ln in lines:
        s, sr = k.create(speakable(ln), voice=VOICE, speed=1.0, lang='en-us')
        starts.append(round(t, 3)); parts.append(s.astype(np.float32)); t += len(s) / sr
        parts.append(np.zeros(int(SR * GAP), dtype=np.float32)); t += GAP
    wav = f'/tmp/c-{cid}.wav'; sf.write(wav, np.concatenate(parts), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                    '-ar', '24000', '-ac', '1', '-b:a', '56k', os.path.join(OUT, f'{cid}.mp3')], check=True)
    os.remove(wav)
    json.dump({'starts': starts, 'dur': round(t, 2), 'sig': sig, 'voice': VOICE}, open(meta, 'w'))
    print('done', cid, f'{t:.0f}s', flush=True)

args = [a for a in sys.argv[1:] if not a.startswith('--')]
files = [a for a in args if a.endswith('.json')] or sorted(glob.glob(os.path.join(ROOT, 'content', 'concepts', 'chains-*.json')))
ids = [a for a in args if not a.endswith('.json')]
for f in files:
    for cid, c in json.load(open(f)).items():
        if ids and cid not in ids: continue
        render(cid, c)
