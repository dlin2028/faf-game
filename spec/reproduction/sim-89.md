# Sim-89 · Waterline and target controls

All 54 [longer AI recordings](#longer-ai-comparison) match the
reference through their measured intervals. Twenty-five include
a natural game end. The other 29 run out of recorded input.
Use this edition for private tests. It still diverges in a
separate private stock-map run on SCMP_039.

## Install

```powershell
.\build.ps1 -Edition sim-89 -LocalLauncher -Output 'out\Tide Lab'
.\build.ps1 -Edition sim-89 -LocalLauncher -Output 'out\Tide Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-89 'out/Tide Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [83 changes](sim-89-changes.tsv)
after [sim-88](sim-88.md). Replace 72 models and 11 existing
actions. The dependency list is unchanged.

Two [independent builds](editions.md) reproduced all 6,355 generated
files (2,673,926,757 bytes). With the [191 runtime inputs](../reference/runtime-inputs.tsv)
the independent installation verified all 6,546 files and
3,473,717,090 bytes. Both ledgers agree. The sim-88 checker
rejected the changed DRA0202 model. The generated files agreed
with the ordinary installation of 6,560 files and 3,473,904,358 bytes. Both supported
shells passed the native and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731` |
| Local | `bddaf5252267091647fd3e0f4367ca27e064d6e1e289f7f2af2d2eb6dc7774ab` |
| Native | `4b838c9963f98b6475823cbc07fe70332d73a8c645a52c209e918eb198dd6c00` |
| Independent | `45ef66b9b41eb47357012bbba4bb7811e9cea39bc575490443d6503e1a4def70` |

## What changed

The [signed measurements](../changes/2026-12-29-waterline-controls.md)
cover 425 rest frames and 110 channels. The simulation selects
numeric slots when deciding which effect to make over water.
A small change in height can choose another branch and change
the number of random draws. Held actions also affect a rider
after release. [T278–T287](../reference/fixtures/T278/method.md)
separates those cases from engineer aim and structure targeting.

The [roster audit](../v2/evidence.md) finds 5,776 exact signed
paths of 7,212, up from 5,347. All 273 observed actions are present.
Of 13,012 channel comparisons, 4,910 match with a binding and
2,940 have no binding on either side. Of the remaining 5,162,
3,840 are omitted, 1,301 differ and 21 are extra. These figures
cover controls. They do not count desyncs or prove a read in play.

## Longer AI comparison

Repeat [T246](../reference/fixtures/T246/method.md) with
[sim-88](../reference/fixtures/T246/sim-88.tsv) and
[sim-89](../reference/fixtures/T246/sim-89.tsv). The 49 prior
matches all hold. The five earlier first differences disappear
at A14 state 10,247, A51 state 10,322, A45 state 11,686,
A11 state 16,376 and A29 state 22,205. A51 previously differed
for three states between scheduled checks.

| Comparison | Sim-88 | Sim-89 |
| --- | ---: | ---: |
| Exact natural finishes of 25 | 22 | 25 |
| Exact through input exhaustion of 29 | 27 | 29 |
| Other recordings of 54 | 5 | 0 |
| Live states compared | 566,244 | 566,688 |
| Different live states | 7,272 | 0 |
| Checks compared | 11,351 | 11,360 |
| Different checks | 145 | 0 |
| Different overlapping tail states | 6 | 0 |
| Same observed army result of 165 | 165 | 165 |
| Same observed result and beat of 165 | 146 | 165 |
| Extra observed armies | 0 | 0 |
| Historical mismatches | 11,238 | 11,247 |

The [army events](../reference/fixtures/T246/events-89.tsv)
include 48 results in unfinished games. The final tables cover
only 117. All 117 now agree in both result and beat, up from
98 exact beats. Limiting each recording to the shortest live
prefix shared by both candidates and the reference gives
566,244 states and 11,351 checks. The earlier 7,272 unequal
states and 145 unequal checks all fall in that shared window.

Both current readers disagree with the historical writer on
all 54 independent fields. The historical count depends on
how many recorded reports the reader reached. This comparison
uses unchanged recordings on the two current providers.
Replay exchange with the historical writer and with an ordinary
FAF peer remain open.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read 73 changed files.
All 5,334 registrations and required shutdown views agreed.
There were no extra shutdown views in the eight runs.

Three earlier attempts on final1 stopped at the shutdown view
check. Each had 73 of the expected 74 packets. All common rows
and the live interval agreed. No packet was synthesized. A
separate setup attempt rejected a stale XES0307 input pin
before replay. The successful run used the verified edition
and the same complete shutdown requirement.

Repeat the [257 recordings](sim-85.md#ordinary-replay-test)
over the same windows. All 74,584 state and view samples each,
1,654 scheduled checks and 887,213 ordered entries agree.
All eleven aiming and hold-fire controls also agree.
The [weapon audit](../v2/evidence.md) retains 700 of 701
confirmed named paths and nine of ten numeric paths. All
129 query signatures, 1,648 launches and 170 beam impacts
still resolve to matching paths. The 472 named paths lacking
a firing observation remain open.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Of these, 212
read a changed file. T03 read 13 and T07 read five.
Both longer games matched all 5,334 registration
rows, every reference state and every scheduled check. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [54 stock starts](sim-79.md#split-and-reclaim) were tested
on sim-79. The independent fields still differ from those stock
layouts. A longer stock test on SCMP_039 first differs at state 2,144 and
check 2,150 in the installed sim-89. The private test supplies
original terrain. Full standalone stock maps, ordinary FAF lobby
hosting and joining, and exchanging unmodified replays with
ordinary clients remain open.
