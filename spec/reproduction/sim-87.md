# Sim-87 · Construction, transport and water effects

Of 54 long AI recordings on independent fields, 32 now match
the current reference through the last available input. Seventeen
include a matching game end. The first disagreement moves later
or disappears in 38 cases. None moves earlier. Use this edition
for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-87 -LocalLauncher -Output 'out\Harbor Lab'
.\build.ps1 -Edition sim-87 -LocalLauncher -Output 'out\Harbor Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-87 'out/Harbor Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [30 changes](sim-87-changes.tsv)
after [sim-86](sim-86.md). Replace 13 models and nine actions.
Add eight actions with confirmed reads.

Two [independent builds](editions.md) reproduced all 6,355 generated
files (2,670,693,517 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. After a temporary space check
failed, a repeat with an uncompressed staging directory verified
all 6,546 files and 3,470,483,850 bytes. Both ledgers agree.
The sim-86 checker rejected DEL0204's added fold action.
The generated files agreed with the ordinary installation of
6,560 files. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `6bd937187a3d4738f2fdfae6bc00e4729d8bb4f4c15cf759f24384f48a100373` |
| Local | `0288278add9db19589907996444707011d809611ef677c288b9500abcc6b4da2` |
| Native | `9b12b04cf5ce63eafc974b20b139e2ea6f362bea02bc043b93b934c68f0521bb` |
| Independent | `098358f285fe1c69afefab1ea5cf63877e120a948cf2a6df4689b81f589f9820` |

## What changed

The [contact measurements](../changes/2026-12-29-attachment-actions.md)
cover the engineer opening and movement controllers, passenger
frames, commander targeting and the sinking sequence. The
[additional loads](../changes/2026-12-29-loaded-actions.md)
cover water transitions, fold and upgrade controls. On A29 the
seven measured actions now reproduce all 34,521 pairs of world
position and forward vector. The first differing state moves
from 5,199 to 13,300. A22 reaches the same end, but
[T266](../reference/fixtures/T266/method.md) still detects an
arm difference outside that result.

The [roster audit](../v2/evidence.md) now finds 5,242 exact
signed paths of 7,212, up from 5,152. All 273 observed actions
are present. Of 13,012 channel comparisons, 4,672 match with
a binding and 2,940 have no binding on either side. The other
5,400 need separate checks for actual simulation use.

## Longer AI comparison

Repeat [T246](../reference/fixtures/T246/method.md) with
[sim-86](../reference/fixtures/T246/sim-86.tsv) and
[sim-87](../reference/fixtures/T246/sim-87.tsv). All ten previous
agreements survive. The first different state moves from A22
at 2519 to A14 at 4238. Its first different check is 4250.

| Comparison | Sim-86 | Sim-87 |
| --- | ---: | ---: |
| Exact natural finishes of 25 | 8 | 17 |
| Exact through input exhaustion of 29 | 2 | 15 |
| Other recordings of 54 | 44 | 22 |
| Live states compared | 562,254 | 562,768 |
| Different live states | 220,244 | 114,300 |
| Checks compared | 11,271 | 11,282 |
| Different checks | 4,409 | 2,287 |
| Different overlapping tail states | 30 | 20 |
| Same army result of 165 | 113 | 122 |
| Same result and beat of 165 | 50 | 68 |
| Historical mismatches | 11,234 | 11,221 |

Limit each recording to the shortest live prefix shared by
the reference and both candidates. Of 559,473 states, 217,463
differed before and 113,877 differ now. Of 11,216 checks, 4,354
differed before and 2,278 differ now. No case has more unequal
states or checks on that shared window.

A30 still splits at 10,497. Sim-86 ended at 23,739. Neither
the reference nor sim-87 reports a game end. The extra 423 states
and nine checks in the sim-87 comparison all differ. Three
previously matching army results, one at the expected beat,
are now missing. Keep this regression visible even though
the aggregate agreement improved.

Both current readers disagree with the historical writer on
all 54 independent fields. These comparisons test the same
recordings on the two current providers. They cannot establish
replay exchange with the historical writer or an ordinary peer.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read 17 changed files.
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
of the recordings read a changed file. T03 read three and T07
read four. Both longer games matched all 5,334 registration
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
