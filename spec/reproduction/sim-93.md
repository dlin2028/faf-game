# Sim-93 · Sensors, aircraft and sinking

Five of the six longer [T360 games](../reference/fixtures/T360/sim-93.tsv)
now agree through the last result. [Sim-92](sim-92.md) matched one.
S53 first differs at state 19,746 on this installation. The
[factory tests](../reference/fixtures/T383/results.md) expose other
failures outside the 318 earlier paired trials.

## Install

```powershell
.\build.ps1 -Edition sim-93 -LocalLauncher -Output 'out\Naval Lab'
.\build.ps1 -Edition sim-93 -LocalLauncher -Output 'out\Naval Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-93 'out/Naval Lab/content' --exclude-root field --exclude-root maps
```

Choose a new output directory. The default remains sim-32.
Use the [60 changes](sim-93-changes.tsv) after sim-92. Replace
15 models and 39 actions. Add six actions with confirmed loads.
The [implementation requirements](../changes/2026-12-29-naval-controls.md)
cover 153 rest corrections and 575 sampled channels.

Both [assembly paths](editions.md) reproduced 6,362 generated files
and 2,686,437,289 bytes. With the [191 runtime inputs](../reference/runtime-inputs.tsv)
the independent kit has 6,553 files and 3,486,227,622 bytes. The
historical kit has 6,567 files and 3,486,414,890 bytes. The independent
[forms build](../forms/sim-93/edition.json) verified 1,437 models and
332 actions. The sim-92 inventory rejected DEL0204.

For the [forms overlay](../forms/editions.md#change-file), stage
`changes.jsonl.gz` in the sim-93 input directory. The compressed
9,514,450 bytes expand to 53,765,915 bytes. The SHA-256 in edition.json
applies to the decoded rows. Compare their original UTF-8 bytes,
including LF boundaries, before parsing. The local and native
launcher plans passed under Windows PowerShell and PowerShell 7.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5` |
| Local | `c017be22299ef89763d2d959de00cdaba35434653c9e8f7e7d3a85324555095f` |
| Native | `e39c8463af225ff9ded18c790334972e58c3319ed489deecb5e5fe4704e54057` |
| Independent | `05fefb4f3608b69987b77aeabe0bb5a099951e0f0997172f0d219205126f7656` |

## Simulation results

Use the [paired procedure](../../tools/differential/README.md) with
the historical manifest. Compare script observations separately
from completed states and keep post-cap tails.

| Trial set | Live equal | Ordered equal | States | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Through T357](../reference/fixtures/T357/sim-93.json) | 216/216 | 216/216 | 60,716 | 1,368 | 893,976 |
| [T374](../reference/fixtures/T374/sim-93.tsv) | 102/102 | 102/102 | 52,842 | 1,152 | 439,414 |
| [T376–377](../reference/fixtures/T383/trials.tsv) | 28/34 | 21/34 | 45,634 | 946 | 1,053,652 |

Only eight of the first 216 comparisons and two of the next 102
agree strictly. Two scheduled end packets remain missing in the
first set. T374 covers 541,352 scripted markers. All 51 pairs
preserve common live observations. T376–377 has 160 native mismatches,
all on the first two flat production groups and the held control.
Keep the treatment arms in T383 separate from the installed results.

## Replay and AI campaigns

Use the unmodified reader on each identified recording. The stock
campaigns T289, T358 and T360 depend on private field mounts.

| Readers | Aligned | Equal live states | Equal checks or stored reports | Equal timed results |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-93.tsv) | 54/54 | 566,688 | 11,360 | 117 |
| [T288](../reference/fixtures/T288/sim-93.tsv) | 54/54 | 606,376 | 12,150 | 277 |
| [T289](../reference/fixtures/T289/sim-93.tsv) | 54/54 | 659,136 | 13,210 | 277 |
| [T358](../reference/fixtures/T358/sim-93.tsv) | 5/5 | 58,892 | 1,179 | 16 |
| [T360](../reference/fixtures/T360/sim-93.tsv) | 5/6 | 116,994 | 2,342 | 26 |

T246 compares fresh readers. Twenty-five finished, 29 exhausted
the input. Retain the 11,246 historical writer mismatches separately.
T288 and T289 finished naturally. Their strict source comparisons
cover 46 and 47 recordings respectively. T358 retains one extra
post-terminal report on S16 and 44 script faults on each side.

T360 has 4,534 unequal live states, 91 differing stored checks
and 91 native desyncs. All occur on S53. The expected end is
24,279. The installed reader reaches no terminal result and matches
none of the four [timed events](../reference/fixtures/T360/sim-93-timed.tsv).
The [first differing entries](../reference/fixtures/T360/S53-19746-entries.tsv)
correspond to a [change of water effect](../reference/fixtures/T360/S53-19746-water.tsv)
at XRA0305 slot 8. Record new experiments in their own editions.

The 257 combat cases matched 74,584 states, 1,654 checks and
887,213 entries. The 229 short AI cases matched 18,113 states
and 578 checks. T03, T04 and T07 matched 17,795 scored states
and 358 checks. In the first T114 pass, trial four had all 73
live views and lacked the separate shutdown view. The complete
unchanged rerun passed all eight trials, 488 states, 16 checks
and 120,184 entries. T297 matched 59 ordinary air-transport
cases, 27,199 states, 590 checks and 330,705 entries. Nine probe
comparisons matched 1,879 poses and 22 launches. Post-cap view or
entry tails differed in 49 ordinary and six probe runs.

These finite checks leave [the acceptance goals](../GOAL.md)
open, including independent stock fields, live lobby hosting
and joining, reciprocal untouched recordings and rights review.
