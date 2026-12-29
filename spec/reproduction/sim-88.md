# Sim-88 · Passenger controls, targeting and sinking

The installed provider matches the reference in 49 of 54
longer AI recordings. Twenty-two include a natural game end.
The first different state disappears in 17 cases and moves
later in four. All 32 previous agreements survive. Use this
edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-88 -LocalLauncher -Output 'out\Harbor Lab'
.\build.ps1 -Edition sim-88 -LocalLauncher -Output 'out\Harbor Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-88 'out/Harbor Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [72 changes](sim-88-changes.tsv)
after [sim-87](sim-87.md). Replace 44 models and 28 existing
actions. The dependency list is unchanged.

Two [independent builds](editions.md) reproduced all 6,355 generated
files (2,671,510,333 bytes). With the [191 runtime inputs](../reference/runtime-inputs.tsv)
the independent installation verified all 6,546 files and
3,471,300,666 bytes. Both ledgers agree. The sim-87 checker
rejected the changed DAL0310 model. The generated files agreed
with the ordinary installation of 6,560 files. Both supported
shells passed the native and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `597a89661da6a451b158e2a4174b3e06142ac20d3d8eb83b6c97c013c93ecf51` |
| Local | `0d55b855c662a31dd34cdc8768416335eb7825df5b7085955d00238ca53d645c` |
| Native | `585bb197204816531ca304c08c2e16058a8e37d95900f75d7b0171080ad0d0c8` |
| Independent | `5246c3ce1cc43151cdd407587e68ebf876a559f5eed32bb0c4acc3b89e8d9f7a` |

## What changed

The [signed measurements](../changes/2026-12-29-passenger-controls.md)
cover 132 rest frames and 104 channels. They restore attachment
positions used for passenger movement, targeting and effects
during sinking. [T262–T283](../reference/fixtures/T262/method.md)
separates observed causes from other uses of the same controls.
The 33 differing arm readings in T266 now agree.

The [roster audit](../v2/evidence.md) finds 5,347 exact signed
paths of 7,212, up from 5,242. All 273 observed actions are present.
Of 13,012 channel comparisons, 4,800 match with a binding and
2,940 have no binding on either side. The remaining 5,272 need
further checks for actual simulation use.

## Longer AI comparison

Repeat [T246](../reference/fixtures/T246/method.md) with
[sim-87](../reference/fixtures/T246/sim-87.tsv) and
[sim-88](../reference/fixtures/T246/sim-88.tsv). The first
different state moves from 4,238 to 10,247 on A14. The first
different check is 10,250. A51 differs for three states
starting at 10,322 despite matching every check. A45 differs
from 11,686, A11 from 16,376 and A29 from 22,205.

| Comparison | Sim-87 | Sim-88 |
| --- | ---: | ---: |
| Exact natural finishes of 25 | 17 | 22 |
| Exact through input exhaustion of 29 | 15 | 27 |
| Other recordings of 54 | 22 | 5 |
| Live states compared | 562,768 | 566,244 |
| Different live states | 114,300 | 7,272 |
| Checks compared | 11,282 | 11,351 |
| Different checks | 2,287 | 145 |
| Different overlapping tail states | 20 | 6 |
| Same observed army result of 165 | 161 | 165 |
| Same observed result and beat of 165 | 94 | 146 |
| Extra observed armies | 6 | 0 |
| Historical mismatches | 11,221 | 11,238 |

The [event comparison](../reference/fixtures/T246/method.md#army-events-across-unfinished-games)
counts results even before a game ends. On A30 all three now
match at the expected beat, up from two results and one exact
beat. Neither candidate has a final player table for A30.
Across the full series the older player-table measure fell
from 122 to 117 matching results as A05 and A40 now reach
input exhaustion like the reference. Timed matches in final
tables rose from 68 to 98. Keep the two measures separate.

Limit each recording to the shortest live prefix shared by
the reference and both candidates. Of 562,476 states, 114,008
differed before and 4,984 differ now. Of 11,276 checks, 2,281
differed before and 99 differ now. No case has more unequal
states or checks on that shared window.

Both current readers disagree with the historical writer on
all 54 independent fields. These comparisons test the same
recordings on the two current providers. They cannot establish
replay exchange with the historical writer or an ordinary peer.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read 52 changed files.
All 5,334 registrations and required shutdown views agreed.
There were no extra shutdown views in the eight runs.

Repeat the [257 recordings](sim-85.md#ordinary-replay-test)
over the same windows. All 74,584 state and view samples each,
1,654 scheduled checks and 887,213 ordered entries agree.
All eleven aiming and hold-fire controls also agree.
The [weapon audit](../v2/evidence.md) retains 699 of 701
confirmed named paths and nine of ten numeric paths. All
129 query signatures, 1,648 launches and 170 beam impacts
still resolve to matching paths. The 472 named paths lacking
a firing observation remain open.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Thirteen
of the recordings read a changed file. T03 read seven and T07
read none. Both longer games matched all 5,334 registration
rows, every reference state and every scheduled check. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [54 stock starts](sim-79.md#split-and-reclaim) were tested
on sim-79. The independent fields still differ from those stock
layouts. Full standalone stock maps, ordinary FAF lobby hosting and joining, and exchanging
unmodified replays with ordinary clients remain open.
