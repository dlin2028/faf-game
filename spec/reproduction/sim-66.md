# Sim-66 · UEL0106 passenger lift

The passenger now rides and arrives at the expected height.
The ordinary pickup differs on three of 421 states, down
from 365. All nine checks agree. Use this edition for
private tests.

## Install

```powershell
.\build.ps1 -Edition sim-66 -LocalLauncher -Output 'out\Passenger Lift'
.\build.ps1 -Edition sim-66 -LocalLauncher -Output 'out\Passenger Lift' -Verify
node spec/inventory/check-generated.mjs --edition sim-66 'out/Passenger Lift/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-66-changes.tsv)
after [sim-65](sim-65.md). Only the UEL0106 fold changes.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-65 checker rejected
the new fold. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `332cb013cd085751982b8d4180282f67735a8ffa3aa80c666826d66f7b2b0c29` |
| Local | `432f6ad511a0a22977ea7535df970d1c5b6ddd1ca467689356bea4af27bebf24` |
| Native | `390d71d5a0b0ddcc67233a844ce277adf92a2867882ac78041038d4bc5e35356` |
| Independent | `130fc78f698190598bc0ebccab26e88c6ae7dc55a2afcf1e4fee2cd0bfbe78cb` |

## Pickup and release

Use the [passenger procedure](../changes/2026-12-28-passengers.md)
and the [bounded lift](../changes/2026-12-28-bounded-lift.md).
Compare `rideuel0106` on UEA0107 through beat 420 inclusive.
The root had the correct total rise but both limits were too
high. The mean exceeds the midpoint by .23715 unscaled units
because the passenger spends more time in the upper part
of its travel.

| Motion | Differing states | Differing checks | Ordered matches of 3,577 |
| --- | ---: | ---: | ---: |
| Sim-65 | 365 | 7 | 3,212 |
| Correct bounds, full-duration lift | 10 | 0 | 3,567 |
| Settle early | 3 | 0 | 3,574 |
| Sim-66 with knee clearance | 3 | 0 | 3,574 |

The final motion gains 362 ordered matches and loses none.
Only the passenger entity differs, on beats 56 through 58.
Every later state agrees, including the release. The other
five rides in T167 retain their earlier results.

The independent lift has mean height 4.70045 and population
standard deviation .27346, against 4.70073 and .28666 in the
aggregate measurements. The first version put the sole .00224
world units below the surface at the start. A small bend at
both knees raised the minimum to .00421. The [clearance test](../../tests/passengers.test.mjs)
includes quarter intervals. The bend keeps every earlier
pickup match and leaves the root motion unchanged.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. None reads the changed fold.
Both passes reproduce sim-65 through the comparison window.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
retain 30 matches on 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-65. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
