# Sim-76 · Two complete replays and 27 recovered cases

Both T03 and T07 agree through game end. The existing four
short recordings, 94 combat recordings and 42 rides agree.
T03 still needs the private SCMP_012 field. Use this edition
for local tests. Four new strategic launch trials and three
experimental construction trials already show further gaps.

## Install

```powershell
.\build.ps1 -Edition sim-76 -LocalLauncher -Output 'out\Escort Lab'
.\build.ps1 -Edition sim-76 -LocalLauncher -Output 'out\Escort Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-76 'out/Escort Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [33 changes](sim-76-changes.tsv)
after [sim-75](sim-75.md). Replace two models and 31 actions.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,232,577 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-75 checker rejected
the DRL0204 fold. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `754e6d2b7f0cb153a2eeeebf7cd5582c41000348571df898503d03ffadbc1318` |
| Local | `a7bfb5ca6d47d7a7a6e174743729d8ee4ef426f8b895c31e302e9885796a6bc2` |
| Native | `cbff8d6f348c46985cc24a92336a78bc94c27d45cb9b3300c48f9c0df91f15e8` |
| Independent | `708ddbd69546f046a9e9f101ced749d56d20b9873b42c4ebf1555b00ab43d601` |

## Deployment and mobile weapons

Apply the [V2 paths and observations](../changes/2026-12-28-mobile-weapons.md).
The [moving weapon tests](../../tests/extended-walk.test.mjs)
exercise ten actions. Target hips move with the weapons.
The independent lower legs follow the resulting knee positions.
The [opening and collapse tests](../../tests/active-openings.test.mjs)
add the URL0402 side guns, its death plume points and three
nonlooping Aeon battery openings. The URL0402 feet stay above
ground during collapse. Part of the hull and hip still enters
the ground by up to .110 world units.

The [passenger tests](../../tests/passenger-controls.test.mjs)
cover eleven folds and four releases. In four cases, only the
first 15 positions after zero differed. In the other seven the
passenger moved under a matching carrier and hook. For URL0001 the
turret and beam differed at beat 35 before the body at 40.
Diagnostic reconstruction in those seven cases reproduced
18,950 slot positions and forward vectors over script ticks
40 through 418. At pickup it reproduced 200 positions and
152 directions. Some earlier direction components differed
by up to 5.96 × 10⁻⁸. Those are observer calculation residuals.

The [mobile gun tests](../../tests/mobile-weapons.test.mjs)
cover both models, UEA0104's 22 additional active takeoff
controls, six independent tube exits and 13 projectile origins.
The 17 firing observations match all 173 distinct slot positions
and signed directions. The observed slide on the UEL0203
barrel is an estimate for these shots. The engine still drives it.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. The four recordings
read four, five, four and three changed inputs respectively.
Both passes matched all 60,092 ordered entries, 244 states,
244 views and eight checks through beat 60. All 5,334 registrations
and all delivered shutdown views agreed.

Compare the same [combat](sim-71.md#ordinary-replay-test)
and [transport](sim-59.md#pickup-and-release) windows. All live
states, checks, views and ordered entries agree. Counts exclude
later replay padding. The two light passenger recordings belong
to the 42 rides.

| Recordings | Exact before | Exact now | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Combat | 78 | 94 | 26,854 | 599 | 328,369 |
| Transport | 31 | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 2 | 842 | 18 | 9,300 |

The first combat difference on sim-75 was Halo at beat 12.
This edition recovers 722 combat states and 13 checks, plus
2,685 transport states and 56 checks. All eleven aiming and
hold-fire controls agree. The four new silo trials have 624
unequal states and 13 unequal checks. They grant the first
missile to isolate launch behavior. The new engineer builds
of UAL0401, URL0402 and XRL0403 also diverge. These seven
cases are outside the preceding table.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed file. The two longer
games matched all 5,334 registration rows, including in the
separate combined trial.

[T03](../reference/fixtures/T03/samples.tsv) uses SCMP_012
from the private installation. Separate model trials on sim-75
show why scheduled checks alone miss errors.

| Inputs | First unequal state | First unequal check | Game end |
| --- | ---: | ---: | ---: |
| Sim-75 | 7,702 | 8,400 | 9,387 |
| UEL0203 only | 8,361 | 8,400 | 9,387 |
| UEA0104 model and takeoff only | 7,702 | None | 10,815 |
| Both in sim-76 | None | None | 10,815 |

The carrier correction alone matched all 217 checks but left
26 states unequal. The combined installation matches all
10,816 reference states and 217 checks. The engine issued
45 warnings. [T07](../reference/fixtures/T07/samples.tsv) on
the independent Relay Plain field matched all 6,428 states
and 129 checks through game end at 6,427. It read no changed
file and issued 107 warnings. Both readers reported zero
desyncs and two additional states after game end.

These tests do not verify independent reconstruction of
SCMP_012, every unit and setting, the FAF service path,
unmodified peer hosting or reciprocal replay exchange.
The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50.
