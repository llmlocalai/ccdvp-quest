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

## Batch 5 (2026-11-27): reasoning-first layer
- content/knowledge-map.json: copy of ccdvp/00-system/ccdvp-map.json v18, with facts re-verified against docs on 2026-11-27 (fallback platforms, Bedrock gaps, hooks exit codes, SDK retries, cache read rates).
- content/concepts/chains-*.json: 117 concepts (96 domain, P1-P5, F1-F14, FW1-2). Each: plain [en, zh], chain of 5 [see, inside, matters, rule, trap], analogy from DoD FM/audit.
- content/glossary.json: ~110 terms; components/Rich.tsx adds hover tooltips (en + zh) on first use per block.
- Pages: /web (Knowledge Web + path finder), /concept/[id] (ChainPlayer + ChainBuilder + facts + traps + links), /detective (12 cases, content/detective.json), /arcade (8 decks, content/arcade.json). Missions list their chains. /listen interleaves chains.
- Audio: scripts/tts/render_concepts.py -> public/audio/c/<id>.mp3/.json. Missing audio falls back to browser speechSynthesis.
- Push: incremental bundles (git bundle create X 69a5df4..main or last pushed sha..main) keep files under the 25 MB transfer cap. The bat row moved: double-click at (300,224) full-res now that tts-work/ exists.

## 2026-11-29: answering and study record backend
- Bank cards are answerable in place (pick, optional confidence, Check answer, explanation, Try again). "Show answer without trying" is not recorded as an attempt. Practice runs end on a scored summary. Deep links: /bank/?d=D2&obj=D2.1&f=missed&scenario=S3.
- Mock: form id, time per item, flags, resume after reload (localStorage ccdvp-mock-run), timer reads answers through refs (fixes the expiry bug), weak-spot list of missed objectives, full mock record.
- Backend: tables answer_attempt and mock_attempt (lib/db.ts). /api/events copies answer and mock events into them, graded on the server by lib/answerKey.ts against content/items (next.config outputFileTracingIncludes ships the items). /api/record returns aggregates; ?format=csv|json exports. GET backfills older answer events.
- Page /record/ (Practice menu and Stats): totals, first-try accuracy, pace, by domain, daily activity, source, confidence calibration, weak-spot list, traps, scenarios, mock history, answer log with on-screen letters.

## 2026-11-29: listen page player always on screen
- /listen/ is a fixed app pane (.listen-app, height 100dvh - 100px): the window never scrolls, so the top bar and player stay visible. Episode list and transcript scroll inside their own boxes. Root cause of the jump: scrollIntoView on the current line also scrolled the window; now the transcript box is scrolled directly, and manual scrolling pauses follow for 6 s ("Current line" button resumes).
- Custom player: prev, back 10 s, play/pause, forward 10 s, next, speed select, seek bar with times. Keyboard: Space/K, J/L or arrows, N/P. Media Session handlers for lock screen, headset, and car buttons.
- Under 900 px the episode list becomes a drawer (☰ n/N button); under 520 px labels shorten. Verified at 390, 640, 1300 px: scrollY stays 0, page fits the viewport, no errors.
- Follow-up (13:55): compact single player bar. Page header and filter chips removed from the top; filters moved into the episode list. Bar row 1: episode kicker, chapter title (+ZH), EN/中文; row 2: controls and seek on one line above 1100 px. Short windows (1233x520): transcript 326 px, up from about 2 lines. Phone title wraps to 2 lines.

## 2026-11-29: flashcards flip back and navigation (components/Flashcards.tsx, used by /flashcards/, review, missions)
- Click, Space, or Enter flips both ways. ◀ ▶ buttons and ← → keys move without rating; ✓ on the last card finishes. 1-4 rate a flipped card and advance. Progress bar and "rated n" counter; a revisited card shows its rating. Each card is scheduled once per session (re-rating changes the label only, so FSRS is not double counted).
