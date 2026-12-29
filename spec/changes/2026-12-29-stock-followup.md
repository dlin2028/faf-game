# T431 · Additional stock fields and altered seats

Use the [T423 native procedure](2026-12-29-stock-seat-coverage.md)
and [T387 reference comparisons](../reference/fixtures/T387/method.md)
for seven further stock fields. Preserve each [T289 field, participant
order and start position](../reference/fixtures/T289/cases.tsv). Keep
the same FAF 3840 packages, scfa-re runtime, registry and ordinary
writer and reader settings. Run at most two low-priority lanes.
Use the same limit of 46,000 server beats, watchdog 10,800 seconds.
Retain the first native recording and its first original-input reader.
A cap without a terminal outcome is a prefix. Preserve failures.

Read each vector left to right in the T289 scenario order. Factions
1 through 4 are UEF, Aeon, Cybran and Seraphim. Equal team numbers
denote allies. Set both cheat and build multipliers to the listed
value. Derive each seed by adding the numeric case suffix to 431000.
Keep all other fields unchanged.

| Case | Cells | Seed | Unit cap | Truce minutes | Factions | Teams | AI | Victory | Cheat and build multipliers |
| --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | ---: |
| S13 | 256 | 431013 | 375 | Off | 4,2 | 3,2 | techcheat,adaptivecheat | demoralization | 1.5 |
| S25 | 512 | 431025 | 500 | 2 | 3,1,4,2,3,4 | 2,3,4,2,3,4 | rush,adaptivecheat,tech,turtlecheat,techcheat,adaptive | decapitation | 1.5 |
| S04 | 1024 | 431004 | 375 | 4 | 2,4,1,3 | 3,2,2,3 | turtlecheat,techcheat,adaptivecheat,medium | demoralization | 1.5 |
| S37 | 256 | 431037 | 375 | Off | 1,3,4 | 4,2,3 | rush,techcheat,adaptivecheat | demoralization | 1.5 |
| S11 | 2048 | 431011 | 375 | 2 | 4,3,2,1,3,2,1,4 | 2,3,2,4,3,4,2,3 | adaptivecheat,tech,medium,techcheat,turtlecheat,adaptive,rush,techcheat | demoralization | 1.5 |
| S54 | 512 | 431054 | 500 | Off | 3,2,4,1 | 2,3,2,3 | adaptive,techcheat,turtlecheat,adaptivecheat | decapitation | 1.5 |
| S49 | 1024 | 431049 | 375 | 4 | 1,4,3,2,4,1,2,3 | 3,2,3,2,2,3,2,3 | techcheat,adaptive,adaptivecheat,rush,turtle,techcheat,medium,turtlecheat | demoralization | 1.5 |

Verify the ordered player fields, map companions, package identities,
seed and setup against the pinned request before scoring. A changed
team, start position, provider or field invalidates the comparison.
Compare every live state and computed check, distinguish missing or
unexpected reports and preserve the ordered army results, terminal
outcome, warnings and faults. Include civilian entries separately.
Report the first unequal operation and any unobserved suffix for the
installed playback. Use no added simulation code or diagnostic hooks
in a scored run. Keep private recordings and unscreened files outside
the project. Share the T423 tables and per-case receipts as they close.
