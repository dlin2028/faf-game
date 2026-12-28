# Sim-78 · Evergreen prop creation

On the 54 private FAF 3840 fields, 26 starts match through beat 75,
up from 19. The change restores 128 states and loses none.
Both synthetic tree recordings and all earlier unit tests in
the live comparison agree. These are private engineering results.

## Install

```powershell
.\build.ps1 -Edition sim-78 -LocalLauncher -Output 'out\Evergreen Lab'
.\build.ps1 -Edition sim-78 -LocalLauncher -Output 'out\Evergreen Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-78 'out/Evergreen Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [30 changes](sim-78-changes.tsv)
after [sim-77](sim-77.md). Replace 30 detail-zero models.

Two [independent builds](editions.md) reproduced all 6,334 files
(2,670,147,357 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-77 checker rejected
the first dc01 child. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `5671823c372044c1d4fa61ea94e6df2ae4cfa7bb9848a7566d13f6285c786284` |
| Local | `87737d495cd85383b516818e6cc927463024c00013f17f352ff4f4c43c2a2164` |
| Native | `e2663a2e2b982a2afb1a5f329124fd0b3b1a63b7804d7fc375b3594b2fab8e79` |
| Independent | `cedac37003bf2184c2c249d20c32c4d63f1ef9693bdd03aac42d592a007b13fc` |

## Split and reclaim

Apply [the child registration rule](../changes/2026-12-28-tree-creation.md)
to nine group models and 21 child models. The independent standing
trees keep their geometry. The damage callback sees a child at the
registered position. The engine then compensates for its root.
The [model tests](../../tests/tree-creation.test.mjs) decode the
generated matrices. They reproduce all 146 registration and
alignment poses at zero and 438 final poses on three independent
placements.

Play [T220](../reference/fixtures/T220/method.md) without observers.
The pilot recovers eight ordered updates at beat 35. The larger
field first differs at beat 55 on sim-77. The engineer diverges
at 75, three ticks after the reclaim orders. The first model
trial used a normalized inverse rest. That recovered the reclaim
sequence and scheduled check, leaving 70 differing updates at
55–63. Preserving the decoded binary32 values clears all 70.

| Recording | States recovered | Exact states and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Pilot | 1 | 121 | 3 | 566 |
| Grove | 55 | 121 | 3 | 1,092 |

## Map starts

Use [the original T02 starts](../reference/fixtures/T02/starts.tsv)
and [T89 controls](../reference/fixtures/T89/survey.md). Select
the 54 private stock fields by revision and file identity. Replace
only the provider, preserving the engine, game packages, field,
orders and settings. Check every live state at beats 0–75, both
scheduled checks and all 5,334 registration rows per start.

[The paired results](../reference/fixtures/T220/starts.tsv)
show 13 readers of changed models. SCMP_001, 006, 007, 009
and X1MP_002, 005, 012 regain complete starts. SCMP_020
first differs at 52, previously 1. The total falls from 486
unequal states to 358 of 4,104. SCMP_018, SCMP_029 and
X1MP_001 still differ at 1. All 108 checks agree on both
installations. The new runs emitted 400 warnings.
The independent substitutes remain separate.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. None read a changed model.
Both passes matched all 60,092 ordered entries, 244 states,
244 views and eight checks through beat 60. All 5,334 registrations
and all required shutdown views agreed. One reader delivered four
extra shutdown views.

Repeat the [sim-77 comparison](sim-77.md#ordinary-replay-test)
over the same windows. The following counts exclude shutdown
padding. All eleven aiming and hold-fire controls also agree.

| Recordings | Exact | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Combat | 94 | 26,854 | 599 | 328,369 |
| Transport | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 842 | 18 | 9,300 |
| Launch | 4 | 1,084 | 24 | 8,555 |
| Experimental builds | 4 | 1,284 | 28 | 12,424 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Eight
recordings in that sweep read changed models. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. Neither read a changed file. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

A separate test on two more synthetic fields still finds 178
unequal states and four failed checks. Those fields exercise
the remaining 31 groups. Independent stock maps, ordinary
FAF lobby hosting and joining, and exchanging unmodified
replays with ordinary clients remain open.
