# Build progress (handoff file)

Repo: /home/claude/ccdvp-quest (container) → copy at C:\Users\Peter-HP\git peter note\claude\ccdvp\platform\ccdvp-quest
GitHub: llmlocalai/ccdvp-quest (public). Vercel: llmlocalais-projects/ccdvp-quest (user's account; not visible to my Vercel MCP, which is icetonges).

## Push procedure (no GitHub connector in claude.ai)
1. Commit in container (git identity Peter Shang / llmlocalai@gmail.com, attribution lines in message).
2. git bundle create /mnt/user-data/outputs/update-<sha>.bundle main (UNIQUE filename; same name gets cached stale) → device_commit_files to ccdvp\platform\update-<sha>.bundle → device_bash: cp update-<sha>.bundle update.bundle
3. Computer use (File Explorer, click tier, display LS37D80xU): double-click ccdvp\platform\push-ccdvp-quest.bat at (302,201) full-res on display LS37D80xU (bat fetches update.bundle, reset --hard, push) → verify with `git ls-remote https://github.com/llmlocalai/ccdvp-quest`.

## Content status
Done (with audio): D2.1-4 D3.1-3 D4.1-2 D5.1-3 D8.1-4, INC-01. Remaining: D1.1-4 D7.1-3 D6.1-2.
Order to write: D3.1 D3.2 D3.3 D5.1 D5.2 D5.3 D4.1 D4.2 D8.1 D8.2 D8.3 D8.4 D2.2 D2.3 D2.4 D1.1 D1.2 D1.3 D1.4 D7.1 D7.2 D7.3 D6.1 D6.2
Each objective: sections story/background/how/why/case/exam (+unwrap when wrapper), 6-8 rules, 4-5 traps (mis ids M1-M15), cues, scene (nodes x0-1000,y0-560; steps keyed to narration line index), ~20-22 narration lines + narrationZh, 6 cards, 5 items (80-150 word stems, distractor evidence, qualifier, ~1-2 multi-select of 5, tag "Dx · Objective").
Audio: python3 scripts/tts/render.py <ids> (Kokoro af_heart; model files in scripts/tts, git-ignored).
Facts: only from CCDV-P-notes.md (knowledge ledger) and the exam guide.


## Batch 4 (2026-11-27)
- All 25 objectives written with narration audio (D1.1-1.4, D2.1-2.4, D3.1-3.3, D4.1-4.2, D5.1-5.3, D6.1-6.2, D7.1-7.3, D8.1-8.4). 87 scenario items.
- Incidents: INC-01 (prompt regression), INC-02 (injection exfiltration), INC-03 (quarter-end 429 storm).
- Answer placement: correct options placed by a deterministic slot formula so A-D spread evenly; incident choices shuffled.
