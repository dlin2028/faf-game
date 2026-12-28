# Sim-70 · Ground batteries and naval emplacement

Six of nine new combat recordings match completely. The
remaining three differ on 78 of 3,989 states in the full
set and four of 85 checks. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-70 -LocalLauncher -Output 'out\Ground Batteries'
.\build.ps1 -Edition sim-70 -LocalLauncher -Output 'out\Ground Batteries' -Verify
node spec/inventory/check-generated.mjs --edition sim-70 'out/Ground Batteries/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [thirteen changes](sim-70-changes.tsv)
after [sim-69](sim-69.md). Replace nine models and two
openings. Add the UEB2401 opening and CANKrilTorpedo01 model.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,220,201 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-69 checker rejected
the new torpedo directory. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `abf929b5ba57d93b3b6b9b8b0b038e8ffa536b91c861a0c0ac977206a1272b1a` |
| Local | `151467150b3a81a29929f24c8e0956103d3a73f92a00b92278afe3c2c3170972` |
| Native | `62757c032afa8a5b9d7143d2fc44e9dbc151575c8eddf764f45d1ea3242376aa` |
| Independent | `685947e14f1b9451d0b5d7d7db8557371dcc5dcaab16d10fb93ab25b4f690bc0` |

## Firing trials

Repeat the [nine tests](../changes/2026-12-28-ground-batteries.md)
through the specified stop on the shared T113 field. Both
reference recordings and their observers agree through the
live windows. These shooters fired 259 projectiles. The pilots
used sim-68. The sim-69 anti-air files do not enter these cases.

| Case | Gun | Differing states before | Now | Matching entries before | Now | Reference |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| prism | UAB2301 | 191 | 35 | 2,246 | 2,787 | 2,822 |
| trio | URB2301 | 210 | 0 | 647 | 3,824 | 3,824 |
| opal | UAB2303 | 175 | 43 | 5,035 | 5,243 | 5,286 |
| rain | UEB2303 | 176 | 0 | 5,027 | 5,286 | 5,286 |
| crag | URB2303 | 175 | 0 | 5,060 | 5,287 | 5,287 |
| tower | UEB2302 | 393 | 0 | 7,957 | 11,427 | 11,427 |
| mesa | URB2302 | 393 | 0 | 6,680 | 11,530 | 11,530 |
| crown | UEB2401 | 398 | 0 | 9,004 | 11,186 | 11,186 |
| shoal | XRB2308 | 342 | 0 | 1,814 | 4,819 | 4,819 |
| Total | | 2,453 | 78 | 43,470 | 61,389 | 61,467 |

The changes recover 2,375 states, 40 checks and 17,919 ordered
entries. Compare entries by position within each beat. The
remaining 78 differing states and views involve five prism
shots from beats 22 through 188 and the single opal projectile
from 246 through 288. Only opal misses check 250. Shoal misses
checks 300, 350 and 400 despite agreement on the published states
and views. Overall 81 of 85 scheduled checks agree.

The [controls](../inventory/ground-batteries.json) restore 14
rack and exit names. The [gap report](../inventory/attachments.md)
now lists 15 genuinely missing names and the same 20 absences.
Trio fires all three exits each pass. The six-way launcher on
XRB2309 uses XRB2308's model. Five recordings agree in full
with only the model changes.

Independent Aeon openings reduce opal from 175 differing states
to 43. Prism retains 35. The new [permanent opening](../reference/fixtures/T188/animation-timing.tsv)
extends both UEB2401 slides and restores the entire crown run.
Supplying the independent [torpedo](../reference/fixtures/T188/models-extra.tsv)
recovers the 213 views that differ while torpedoes are in flight.
Both files had positive [runtime reads](../reference/fixtures/T188/access.tsv).

The [model tests](../../tests/ground-batteries.test.mjs) verify
control ordering and reserved joints in both writers, aggregate
opening travel, sleeve overlap, exhaust supports and clearance
through intermediate steps. The first pilot put four pedestals
below ground. Vertical supports fixed their clearance. Adding
the moving turntable, guide, fixed vents and upright launch
tubes preserved the nine replay results.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. The first recording reads the three UEF
guns, the second both Aeon guns and their openings and the third
the four Cybran guns. The fourth reads none of the changes. Both
passes reproduce sim-69 through the comparison window.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures.
All eleven aiming and hold-fire controls still agree.
The [prior combat set](sim-69.md#ordinary-replay-test)
retains its 58 full matches in 85 recordings. Including the
nine above brings the total to 64 of 94.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-69. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
