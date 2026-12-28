# Sim-79 · All 54 private map starts agree

The installed provider matches all 54 stock map recordings
through beat 75 and all 20 independent prop interactions.
T03 and T07 still agree through game end. The private stock
fields are excluded from the build. Use this edition for
local tests.

## Install

```powershell
.\build.ps1 -Edition sim-79 -LocalLauncher -Output 'out\Forest Lab'
.\build.ps1 -Edition sim-79 -LocalLauncher -Output 'out\Forest Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-79 'out/Forest Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [68 changes](sim-79-changes.tsv)
after [sim-78](sim-78.md). Replace 68 detail-zero models.

Two [independent builds](editions.md) reproduced all 6,334 files
(2,670,147,357 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-78 checker rejected
the first cactus01 child. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `1e5c279fd482b9eac2bd9bb878c73483c96149da170a88dde22afe78d23b0433` |
| Local | `c1bd037e19b39d3ab72219c711e3e325c3c99c4eca705bb1aa6fa576cdc09ec8` |
| Native | `401b2fe9e8be32e207f236f9400c87d50d53310f53bdefb208e5960c3e783cd5` |
| Independent | `a54c2ddc444a3b78839bdc1dddb8196cfdae6ddeb67496fff79a0ca3a5e4eafc` |

## Split and reclaim

Apply [the group rules](../changes/2026-12-28-tree-families.md)
to 31 additional owners and 37 individual trees. Of the 42 children
read by [T222](../reference/fixtures/T222/method.md), two already
use sim-78's correction and three retain their earlier tundra
pitch. Keep all standing trees on the independent geometry.
No change to physics, child blueprints, collision, reclaim or
random calls is needed.

The [decoder tests](../../tests/tree-creation.test.mjs) check all
655 registrations and aligned neutral outputs, plus 1,456 final
poses in other orientations and locations. The two independent
model writers agree. The intermediate compensations on 42 roots
agree numerically. Some intermediate zeros have different signs.
No sign reaches a different registered or aligned result in these
observations. Each recording below is an ordinary run through
its inclusive limit.

| Test | First difference before | States recovered | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pilot | None | 0 | 121 | 3 | 566 |
| Grove | None | 0 | 121 | 3 | 1,092 |
| Arid | 55 | 74 | 171 | 4 | 1,683 |
| Canopy | 55 | 104 | 171 | 4 | 1,710 |

Arid and Canopy previously diverged in the engineer's update
at 112 and 83 after the split. Checks at 100 and 150 differed
in both cases. In Arid the published state at 100 agreed.
This edition recovers all affected states, checks and entries.

## Map starts

Repeat [the 54-field test](sim-78.md#map-starts) with both
installations and the same private stock field inputs.
All 5,334 registrations match on each field. Each start includes
beats 0 through 75. [The paired results](../reference/fixtures/T222/starts.tsv)
give the first differing beat, changed reads, recoveries and
losses separately for each field.

| Edition | Exact starts | Unequal live states | Failed checks |
| --- | ---: | ---: | ---: |
| Sim-77 | 19 | 486 | 0 |
| Sim-78 | 26 | 358 | 0 |
| Sim-79 | 54 | 0 | 0 |

Of 38 starts that read a newly changed model, 28 regain complete
agreement. No previously matching state was lost. All 4,104
states and 108 checks match. The engine emitted 400 warnings.
This result requires private map files. The 54 [independent
Atlas fields](../atlas/trials/README.md) have different layouts.
These short starts do not establish identical full games.

## Independent interaction fields

Use the [T28 scenes and recordings](../reference/fixtures/T28/method.md)
with the same two ordinary armies and a fresh private reader.
Verify the field inputs and replay against the [receipts](../reference/fixtures/T28/pins.tsv)
and compare the published state and scheduled check on the same
beat. These [20 scenes](../reference/fixtures/T222/interactions.tsv)
cover 6,620 states and 148 checks per installation. This comparison
does not establish equivalence of every private field input.

| Edition | Exact | Unequal states | Failed checks | Warnings |
| --- | ---: | ---: | ---: | ---: |
| Sim-77 | 7 | 329 | 21 | 161 |
| Sim-78 | 12 | 45 | 8 | 148 |
| Sim-79 | 20 | 0 | 0 | 140 |

The earliest previous difference was the early split at beat 20.
Across both new editions all 329 states recover.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. None read a changed model.
Both passes matched all 60,092 ordered entries, 244 states,
244 views and eight checks through beat 60. All 5,334 registrations
and all required shutdown views agreed. One reader delivered seven
extra shutdown views.

Repeat the [sim-78 comparison](sim-78.md#ordinary-replay-test)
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
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. Neither read a changed file. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

A separate upgrade trial on sim-77 showed an engineer pod and
four shield upgrades under fire still need attention. This edition
does not change their models or actions. Full standalone stock
maps, ordinary FAF lobby hosting and joining, and exchanging
unmodified replays with ordinary clients remain open.
