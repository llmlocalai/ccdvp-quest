"""Mixed Chinese/English phonemizer for Kokoro: misaki for Chinese, espeak (via kokoro) for Latin terms."""
import re
from misaki import zh
_g = zh.ZHG2P()
SPELL = {'API': 'A P I', 'SDK': 'S D K', 'MCP': 'M C P', 'ITPM': 'I T P M', 'OTPM': 'O T P M', 'RPM': 'R P M', 'TTFT': 'T T F T',
         'SLO': 'S L O', 'SLI': 'S L I', 'ZDR': 'Z D R', 'PII': 'P I I', 'ID': 'I D', 'CI': 'C I', 'GL': 'G L', 'FMR': 'F M R',
         'CUI': 'C U I', 'RAG': 'rag', 'TAS': 'T A S', 'CVN': 'C V N', 'JSON': 'jason', 'HTTP': 'H T T P', 'PR': 'P R', 'OWASP': 'oh wasp', 'NIST': 'nist'}
LAT = re.compile(r"[A-Za-z][A-Za-z0-9_.\-/']*(?:\s+[A-Za-z][A-Za-z0-9_.\-/']*)*")
def phonemize(text, k):
    text = text.replace('`', '').replace('**', '').replace('*', '')
    out = []; last = 0
    for m in LAT.finditer(text):
        if m.start() > last: out.append(_zh(text[last:m.start()]))
        words = ' '.join(SPELL.get(w, w) for w in re.split(r'\s+', m.group(0).replace('_', ' ').replace('.', ' point ') if re.search(r'\d\.\d', m.group(0)) else m.group(0).replace('_', ' ')))
        out.append(k.tokenizer.phonemize(words, 'en-us').strip())
        last = m.end()
    if last < len(text): out.append(_zh(text[last:]))
    return ' '.join(x for x in out if x).strip()
def _zh(s):
    r = _g(s); r = r[0] if isinstance(r, tuple) else r
    return r.strip()
