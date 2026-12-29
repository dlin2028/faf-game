# Sim-86 · Aircraft impacts and engineer attachments

Across 54 AI recordings, the first difference moves later or
disappears in 34 cases. None moves earlier. Eight of 25 games
with a recorded reference ending now agree in full, up from six.
Two other games agree up to exhaustion of the recording.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-86 -LocalLauncher -Output 'out\Harbor Lab'
.\build.ps1 -Edition sim-86 -LocalLauncher -Output 'out\Harbor Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-86 'out/Harbor Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [12 changes](sim-86-changes.tsv)
after [sim-85](sim-85.md). Replace eight aircraft models,
three engineer models and UAL0105's opening action.

Two [independent builds](editions.md) reproduced all 6,347 files
(2,670,601,049 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The first installation stopped
at a space check. After compressing closed logs, the second run
verified 6,538 files and 3,470,391,382 bytes. Both ledgers agree.
The sim-85 checker rejected the changed UAA0101 model. The
generated files agreed with the ordinary installation.
Both supported shells passed the native and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `4629d82d5fdd86daa9b08529e90f7806a15c4581c6a786681b8753600ce928bb` |
| Local | `5d576f85ee944f17968c5e8dbe2a2f839022420ae7c6b86daa5baea468661b44` |
| Native | `4593f62d623272a2d7d748f5d367de23dfb1a305c4e099e237dec4c8df10d3f9` |
| Independent | `ead609ef776509a09cd1341889cd8e56ec0100e4e83f459d73ecbab7cfda89ed` |

## Water effects and boarding

The [aircraft measurements](../reference/fixtures/T248/method.md)
separate two effects. At 3570 in A01 the selected URA0101
exhaust crosses the water line. This changes the next random
draw. Correcting only the root left the failure in place.
At 3493 in A02 it is the orientation of XSA0101's root on
the sinking object that changes one radar contact. Keep the
ordinary [impact calculation](../changes/2026-12-28-aircraft-impacts.md).

The [engineer measurements](../reference/fixtures/T249/method.md)
isolate a different branch of the same effect. In A08 a submerged
UAL0105 wake point selects a lifetime of 141. The old position
skipped the draw. A29 starts XSB1101 one beat early with the
old XSL0105 arm. Correct the [arm, sockets and numeric controls](../changes/2026-12-28-engineer-attachments.md)
without changing the orders or scheduling.

In A03, correcting the URL0105 passenger moved the first unequal
state from 4580 to 9815. The [next passenger](../reference/fixtures/T250/method.md)
is UAL0105. Its root is bound even with the opening paused.
Preserving that binding restored the remaining 14 checks.
All 10,514 states, 211 checks and all four results with their
times agree. Both readers end at 10,511. The previous candidate
ended at 10,023. Across T248–T250 the generated controls match
all 263 measured positions and forward directions.

## Longer AI comparison

Replay [T246](../reference/fixtures/T246/method.md) independently
with [sim-85](../reference/fixtures/T246/sim-85.tsv) and
[sim-86](../reference/fixtures/T246/sim-86.tsv). A03 and A19
now agree through game end. A37 joins A41 in agreeing through
input exhaustion. All seven previous agreements survive. The
earliest differing state moves from A25 beat 1616 to A22 beat
2519. In A25 the next difference is at 6180. A22's first
different check is 3750. A39 has an earlier check at 2750.

| Comparison | Sim-85 | Sim-86 |
| --- | ---: | ---: |
| Exact natural finishes of 25 | 6 | 8 |
| Exact through input exhaustion of 29 | 1 | 2 |
| Other recordings of 54 | 47 | 44 |
| Live states compared | 557,809 | 562,254 |
| Different live states | 329,455 | 220,244 |
| Checks compared | 11,184 | 11,271 |
| Different checks | 6,593 | 4,409 |
| Different overlapping tail states | 44 | 30 |
| Same army result of 165 | 105 | 113 |
| Same result and beat of 165 | 23 | 50 |
| Historical mismatches | 11,339 | 11,234 |

For a comparison on identical windows, limit each recording
to the shortest live prefix shared by all three readers.
Of 554,030 states, 325,676 differed before and 214,816 differ
now. Of 11,108 checks, 6,517 differed before and 4,302 differ
now. A02 is the only case with more differing live states
using the two separate windows. It first differs at 4738 instead
of 3493. The shared window extends by 1,272 states, with 166
more unequal states and two more unequal checks. Its end at
12,627 is still 92 beats later than the reference.

Both current readers disagree with the historical writer on
all 54 independent fields. These comparisons test the same
recordings on the two current providers. They cannot establish
replay exchange with the historical writer or an ordinary peer.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all eleven changed models and the action.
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
of the recordings read a changed file. T03 read four and T07
read three. Both longer games matched all 5,334 registration
rows, every reference state and every scheduled check. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [54 stock starts](sim-79.md#split-and-reclaim) were tested
on sim-79. The independent fields still differ from those stock
layouts. Full standalone stock
maps, ordinary FAF lobby hosting and joining, and exchanging
unmodified replays with ordinary clients remain open.
