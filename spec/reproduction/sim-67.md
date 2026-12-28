# Sim-67 · Passenger travel

UEL0301 now matches the entire pickup, flight and release.
Thirty-one of 42 transport recordings agree, up from 30.
Four other passengers recover 1,300 ordered matches. Use
this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-67 -LocalLauncher -Output 'out\Passenger Travel'
.\build.ps1 -Edition sim-67 -LocalLauncher -Output 'out\Passenger Travel' -Verify
node spec/inventory/check-generated.mjs --edition sim-67 'out/Passenger Travel/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [nine replacements](sim-67-changes.tsv)
after [sim-66](sim-66.md). Five folds and four separate releases change.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-66 checker rejected
the new UAL0001 fold. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `5544f0cf197687c4d501384a273ac141843e02c6a57c9fc140d92c820cadb4f0` |
| Local | `7839f97a889ca6b8e8dd3a6de959362af83454028cc58e318f1ca17f376ae495` |
| Native | `467c796421be04582bcc83cdffb2b109fa7427f08285f3557fec01b273528862` |
| Independent | `f72fbdd8239b653f320dff2bb7a00f88cd247c9c0c9045de3e32e9dbf4f1e02f` |

## Boarding

Use the [passenger travel limits](../changes/2026-12-28-passenger-travel.md)
and the [ten transport tests](sim-56.md#pickup-and-release).
The earlier model used the arithmetic mean as the center of
travel. On five passengers the root rises, then spends most
of the fold near its upper limit. Use the measured range,
preserve the constant rotation and have the root settle
before the knees finish bending.

| Ride | Differing states before | Differing states now | Checks regained | Ordered matches gained |
| --- | ---: | ---: | ---: | ---: |
| UAL0001 | 381 | 3 | 8 | 378 |
| UAL0301 | 381 | 3 | 8 | 378 |
| UEL0001 | 381 | 4 | 8 | 377 |
| UEL0301 | 381 | 0 | 8 | 381 |
| URL0001 | 386 | 386 | 0 | 167 |

Across the ten rides the number of differing states falls
from 3,815 to 2,301 of 4,210. Of 90 scheduled checks, 48
still differ, down from 80. Ordered entry differences fall
from 4,577 to 2,896 of 36,606. No prior match was lost.
Unit updates retain their [corrected timing](sim-56.md#release-timing).

With the corrected limits but a full-duration rise, the first
four passengers still differed on 81 states in total and at
check 50 in every case. Letting each settle after one fifth
of its fold brings the total to ten differing states. Only
beats 40–42 differ on the two Aeon rides. UEL0001 still
differs on 40–43. UEL0301 agrees on all 421 states, 421
views, 3,577 entries and nine scheduled checks.

URL0001 has separate translation ranges and rotations during
boarding and release. Passenger differences fell from 381
to 214. The beam still differs from beat 35 through 420.
Using separate carrying heights did not improve the result.
Keep the common height. UEL0303 also tilts on its ride.
Changing height alone and adding independent pitch both
left all 381 differing states. Neither pilot is included.

The [motion tests](../../tests/moving-passengers.test.mjs)
keep the old limits on sim-56 and check the new bounds,
constant components, folding, ground clearance between
poses and carrying height on sim-67.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. None reads a changed passenger action.
Both passes reproduce sim-66 through the comparison window.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-66. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
