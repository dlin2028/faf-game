# Switchyard matrix sources

I authored `tools/matrix.py` and `tests/test_matrix.py` in this folder.

- `.audit/boundary.md`, `.audit/matrix/spec.md` and `faf-game/spec/arena.md` define the scope and match criteria.
- `faf-game/tools/play.py`, `faf-game/tools/proof.py` and `faf-game/tools/installed.py` define the launcher, verifier and private overlay interfaces.
- `faf-game/bin/SupComDataPath.lua` and `faf-game/lua/RuleInit.lua` define the standalone mounts and runner speed.
- `faf-game/.local/runs/yard-z_74pkkg/{run.json,{west,east}/{files.tsv,stdout.txt,digests.txt,orders.csv,links.csv,schedule.txt,replay-*/{files.tsv,stdout.txt,digests.txt}}}` provided sample trace formats. `faf-game/.local/matrix-9i3xnbyg/matrix.json` showed the staged results.
- I staged the new `faf-game/{lua,bin,maps,adapter,spec/launch.lua,tools/{installed,proof,play}.py}` in `.audit/matrix/scratch/project`. I used `faf-game/.local/yard-headless` and `scfa-re/build/local-live/headless` only as executables. Only native processes read installed game data. The new captures stay in `scratch/project/.local`.

For the worker process I used `pstack 1.0.1 skills directory` with `poteto-mode/{worker.md,SKILL.md,references/codex-tools.md,playbooks/feature.md}` and `{architect,unslop,technical-writing,principle-foundational-thinking,principle-model-the-domain,principle-build-the-lever,principle-boundary-discipline,principle-test-behavior-not-implementation,principle-prove-it-works}/SKILL.md`.
