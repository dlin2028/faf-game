# Construction results for the private provider

The provider completed all 16 scripted orders in the [synthetic T06 trials](2026-12-24-construction.md). It failed the stock comparison. The earliest published-state difference occurred in `final3` at beat 1, before the construction queue started. The first differing scheduled checksums appeared at beat 50. The tests do not isolate the cause.

## Reproduce the comparison

From the repository root, use Node 24 on Windows x64. Point `$installation` to an independently validated private package and `$tools` to the [L02 reader, server and Lua tool](../reference/fixtures/L02/builds.tsv) directory. The parent directory of `$output` must exist. Use a new local directory outside both inputs, with an ASCII path. No launched case requires any original installation data.

```powershell
node --test tests/construction.test.mjs
node tools/construction.mjs $installation $tools $output
$LASTEXITCODE
```

The runner checks the declared archive pins and exact initialization. It never opens installed content or archives itself. Validate the complete installation separately before invoking it. Each trial stages byte-identical copies of the three native tools to contain their diagnostic log. Only the synthetic map and four-file scenario are mounted ahead of the installed provider. A new reader runs on each fresh server recording. The runner checks the replay trace against the expected physical files. For the shared access checker it projects only the exact private initialization and four map paths onto the corresponding logical installation entries in memory. A direct access to one of the shadowed installed paths fails validation. The reader uses the recorded scenario header and need not open its descriptor.

Exit 0 means all compared observations matched with complete evidence. Exit 2 records a measured difference against the fixtures or incomplete recorded checks. Exit 1 indicates a failed execution, invalid evidence or disagreement between source and playback. Read `comparison.json` in the output directory. It records identities, observed counts, earliest differences and the playback tail. The private trial tree retains logs, inputs, recordings and process arguments. Keep that tree out of packages and published evidence.

## What repeated

Two independent sweeps used Node v24.24.0, engine `3478e1617c8d20e97d5ec1789c58b70ebf759406`, FAF 3840 and manifest SHA-256 `489fe54900ade8298021e4d222e1225520304d2c48f2a8114add358f504f16ee`. The three test tool pins matched L02. The executable hashes differ from the [T03 tool pins](../reference/fixtures/T03/pins.tsv) cited by the reference experiments. The math runtime was not independently identified, so a difference cannot be assigned to provider data alone. The first sweep ran capture and analysis separately. The second ran the integrated CLI, which returned comparison status 2.

Each sweep used thirteen source processes and thirteen new replay processes. The live schedules, scenario records and blueprint registrations agreed across sweeps. [The case table](construction-runs.tsv) lists counts per sweep, plus separate recording identities and playback lengths. State and check columns count equal samples anywhere in the live interval, including those after a divergence. First differences use zero-based beats or scenario-record indices. A dash means no observed difference.

| Observation per sweep | Own replay | T06 comparison |
| --- | ---: | ---: |
| Published states | 1,275 / 1,275 | 422 / 1,275 |
| Scheduled checksums | 33 / 33 | 19 / 33 |
| Scenario records | 6,852 / 6,852 | 6,850 / 6,852 |

Only `resource1` matched every state and scheduled checksum in the stock tables. The raw recordings contained 29 of 33 required VerifyChecksum reports in each sweep. Each of `final1` through `final4` lacked its beat 50 report. The sidecar checksum files and independent replays both included it. This remains a recording coverage failure. Extra playback states numbered 114 and 117 across the two sweeps, respectively. Each game stopped at its prescribed beat without a natural result.

## What players could build in these trials

The four traversal games matched all 2,858 ordered observations. They covered 429 actors including the four commanders, 425 distinct outputs, 2,761 positive choices at tick 5 and 2,773 at tick 9. Every placement, status, movement and disappearance sample matched. Direct creation of a completed actor exercises initialization. The separate active orders below exercised construction and resource use. The fifty deposit observations also matched.

| Action | First full fraction by seat |
| --- | --- |
| Scout from factory | 37, 37, 36, 52 |
| Engineer from factory | 137, 137, 137, 137 |
| Wall from commander | 24, 27, 24, 28 |
| Power generator from commander | 134, 137, 134, 138 |

All active build samples matched. Across active orders and controls, 3,910 of 3,912 live flow rows and 31 of 32 timing summaries matched. In `mobilectrl` seat 2, the first other unit appeared at tick 102 instead of 101. At tick 102, usage was still zero. The reference recorded 0.80000001192093 mass and 7 energy. The provider first recorded those values at 103. A control contains no scripted order. The AI remains active.

Each reader matched all 5,334 registry entries. Its physical data trace included members of effects, env, loc, lua, meshes, projectiles and units, plus declared model and wreckage files and the private map. Model counts in the table are distinct generated SCM paths within each replay. No selector instrumentation was used. The trace covers the reader's virtual filesystem only.

Each sweep yielded 130 server warnings and 130 reader warnings. Every process reported missing preferences, a failed GetPreference call, zero map props and absent expansion markers. Isolated profile discovery and missing Installed.Prefs contributed additional warnings. The active wall and mobile structure cases also reported one AddUnitCallback fault per process. These faults occurred during runs that reached full fraction. The outcomes establish neither correct callbacks nor stock compatibility. The omitted `start1` case requires an original map. No peer, focused, desktop or natural-finish result follows from this profile.
