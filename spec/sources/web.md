# Switchyard browser

The implementation uses two local project inputs.

* `.audit/boundary.md` sets the independent source and output limits.
* `faf-game/spec/arena.md` defines the positions, team numbers, scoring, state fields, native IDs and move format.

The controller owner confirmed the seat URL prefix, JSON replies, same-origin policy, and optional `verifying` flag in this run. No engine, retail or external source or asset was used. The art, icons and UI are original.

The worker instructions used these files under `pstack 1.0.1 skills directory` for process only.

* `poteto-mode/worker.md`, `poteto-mode/SKILL.md`, `poteto-mode/references/codex-tools.md`, `poteto-mode/playbooks/feature.md`
* `architect/SKILL.md`, `unslop/SKILL.md`, `technical-writing/SKILL.md`
* `principle-model-the-domain/SKILL.md`, `principle-experience-first/SKILL.md`, `principle-foundational-thinking/SKILL.md`, `principle-boundary-discipline/SKILL.md`, `principle-prove-it-works/SKILL.md`, `principle-test-behavior-not-implementation/SKILL.md`, `principle-build-the-lever/SKILL.md`

I authored `web/index.html`, `web/yard.css` and `web/yard.js`. They are the complete page and require no packages. I wrote `browser-check.mjs` to run a temporary server and drive a fresh headless Chrome profile. The temporary browser fixture exercised mock state and moves. It remains in the private test workspace with the screenshots. Live engine verification is separate.
