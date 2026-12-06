# CCDV-P Quest · Case Command

Game-based deep-study platform for the Claude Certified Developer – Professional exam.
Every mission is one exam objective, taught in plain language inside one running case:
the OpenLedger close agent, a fictional accounting-software case (names and numbers are illustrative).

- Next.js static export (`output: 'export'`), deployed on Vercel from GitHub.
- Progress is stored in the browser (localStorage); export/import on the Readiness page.
- Content: `content/objectives/<id>.json` (schema in `lib/types.ts`), incidents in `content/incidents/`.
- Narration: `python3 scripts/tts/render.py [ids]` renders Kokoro (af_heart) MP3 + line timings into `public/audio/`.
  Model files (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) come from the kokoro-onnx GitHub release and are git-ignored.

Practice items are original. None come from the real exam.
