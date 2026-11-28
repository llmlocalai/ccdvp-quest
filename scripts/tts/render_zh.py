"""Render Chinese narration with Kokoro v1.1-zh (misaki zh 1.1 G2P; Latin terms via espeak en-us).
Usage: render_zh.py missions|concepts|book [ids...]
Writes public/audio/zh/<id>.mp3+.json (missions, book) or public/audio/c-zh/<id>.mp3+.json (concepts)."""
import json, sys, os, glob, subprocess, hashlib, re
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from misaki import zh

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
VOICE, SR, GAP, LEAD = os.environ.get('ZH_VOICE', 'zf_001'), 24000, 0.45, 0.35
k = Kokoro(os.path.join(HERE, 'kokoro-v1.1-zh.onnx'), os.path.join(HERE, 'voices-v1.1-zh.bin'))
ke = Kokoro(os.path.join(HERE, 'kokoro-v1.0.onnx'), os.path.join(HERE, 'voices-v1.0.bin'))
SPELL = {'API':'A P I','SDK':'S D K','MCP':'M C P','ITPM':'I T P M','OTPM':'O T P M','RPM':'R P M','TTFT':'T T F T','SLO':'S L O','SLI':'S L I',
         'ZDR':'Z D R','PII':'P I I','ID':'I D','CI':'C I','GL':'G L','FMR':'F M R','CUI':'C U I','TAS':'T A S','CVN':'C V N','JSON':'jason',
         'HTTP':'H T T P','PR':'P R','OWASP':'oh wasp','NIST':'nist','SSE':'S S E','OAuth':'oh auth','BM25':'B M twenty five','LLM':'L L M','RAG':'rag',
         'SQL':'sequel','PDF':'P D F','FM':'F M','DoD':'D O D','SSN':'S S N','MDM':'M D M','A/B':'A B','UUID':'U U I D','ERP':'E R P','NFR':'N F R','PBC':'P B C','GAO':'G A O'}
def en_cb(t):
    words = ' '.join(SPELL.get(w, w) for w in re.split(r'\s+', t.replace('_', ' ').replace('-', ' ')))
    return ke.tokenizer.phonemize(words, 'en-us')
g2p = zh.ZHG2P(version='1.1', en_callable=en_cb)
def ph(t):
    t = t.replace('`', '').replace('**', '').replace('*', '').replace('_', ' ').replace('→', '，').replace('×', '倍')
    r = g2p(t); return (r[0] if isinstance(r, tuple) else r).replace('❓', ' ')

def speak_lines(lines, out_dir, oid):
    os.makedirs(out_dir, exist_ok=True)
    sig = hashlib.sha1((VOICE + json.dumps(lines, ensure_ascii=False)).encode()).hexdigest()[:12]
    meta = os.path.join(out_dir, f'{oid}.json')
    if os.path.exists(meta) and json.load(open(meta)).get('sig') == sig and '--force' not in sys.argv: return
    parts, starts, t = [np.zeros(int(SR * LEAD), dtype=np.float32)], [], LEAD
    for ln in lines:
        starts.append(round(t, 3))
        # long lines: split on sentence ends so the model keeps good prosody
        for seg in [s for s in re.split(r'(?<=[。！？；])', ln) if s.strip()]:
            p = ph(seg)
            if not p.strip(): continue
            for chunk in [p[i:i + 480] for i in range(0, len(p), 480)]:
                s, sr = k.create(chunk, voice=VOICE, speed=1.0, is_phonemes=True)
                parts.append(s.astype(np.float32)); t += len(s) / sr
            parts.append(np.zeros(int(SR * 0.12), dtype=np.float32)); t += 0.12
        parts.append(np.zeros(int(SR * GAP), dtype=np.float32)); t += GAP
    wav = f'/tmp/zh-{oid}.wav'; sf.write(wav, np.concatenate(parts), SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '56k', os.path.join(out_dir, f'{oid}.mp3')], check=True)
    os.remove(wav)
    json.dump({'starts': starts, 'dur': round(t, 2), 'sig': sig, 'voice': VOICE}, open(meta, 'w'))
    print('done', oid, f'{t:.0f}s', flush=True)

LAB = ['你看到什么。', '实际发生了什么。', '为什么重要。', '规则。', '陷阱。']
mode = sys.argv[1]; ids = [a for a in sys.argv[2:] if not a.startswith('--')]
if mode == 'missions':
    for f in sorted(glob.glob(os.path.join(ROOT, 'content', 'objectives', '*.json'))):
        o = json.load(open(f))
        if ids and o['id'] not in ids: continue
        speak_lines(o.get('narrationZh') or [], os.path.join(ROOT, 'public', 'audio', 'zh'), o['id'])
elif mode == 'concepts':
    titles = {}
    def walk(n):
        titles[n['id']] = n.get('zh', n['id'])
        for c in n.get('children', []): walk(c)
    walk(json.load(open(os.path.join(ROOT, 'content', 'knowledge-map.json')))['tree'])
    files = sorted(glob.glob(os.path.join(ROOT, 'content', 'concepts', 'chains-*.json')))
    for f in files:
        for cid, c in json.load(open(f)).items():
            if ids and cid not in ids: continue
            lines = [titles.get(cid, cid) + '。', c['plain'][1]] + [LAB[i] + s[1] for i, s in enumerate(c['chain'])] + ['在你的世界里。' + c['analogy'][1]]
            speak_lines(lines, os.path.join(ROOT, 'public', 'audio', 'c-zh'), cid)
elif mode == 'book':
    for f in sorted(glob.glob(os.path.join(ROOT, 'content', 'book', '*.json'))):
        b = json.load(open(f))
        if ids and b['id'] not in ids: continue
        speak_lines([p['zh'] for p in b['paras']], os.path.join(ROOT, 'public', 'audio', 'book-zh'), b['id'])
