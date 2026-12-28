# Sim-63 · URL0001 support

The URL0001 beam follows the walking commander more closely.
The position error fell 55% across 46 walking observations.
None matched exactly. The four short replay scores are unchanged.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-63 -LocalLauncher -Output 'out\Commander Turn'
.\build.ps1 -Edition sim-63 -LocalLauncher -Output 'out\Commander Turn' -Verify
node spec/inventory/check-generated.mjs --edition sim-63 'out/Commander Turn/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-63-changes.tsv)
after [sim-62](sim-62.md). Only the URL0001 walk changes.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-62 checker rejected
the new walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `3a0551eb8ea97a79daba765d148ac2622cc455e4737a04b8f0c6be5600caf48c` |
| Local | `76906ec7a1e4a12989903847b3f4d21996a70248f493d563409ff6a5589df498` |
| Native | `b160e606b9b85686ca23922b80354664536422cdf3ccb8840f9f8d10ac1868d0` |
| Independent | `d48ce1fdc702d2cde6a79d70236e39379f0cc8954d56ad2705252a396cb5a436` |

## Turning under load

Keep the [three-point test](../changes/2026-12-28-commander-turn.md)
separate from the [live movement test](sim-60.md). The first
uses owner axes and excludes the repeated endpoint. The second
compares each observed position with its counterpart in the
ordinary recording. It includes aiming and terrain. Pool all
walking observations for each unit without shifting their clocks.

For controls 7, 21 and 22, compute the mean and the half-range
along each axis. Compare each vector to the reviewed value in
world units. Take the root mean square of the three vector
lengths for each measurement. The error in the mean decreased
from .00316 to .00045. The error in the half-range decreased
from .01226 to .00790. Each foot still plants once per stride.

A first design improved the whole-cycle means but increased
the beam's walking error from .061807 to .062333. Reject that
version. Coupling the height to lateral load lowered both
the typical and the largest error. The Z component increased.

| URL0001 beam while walking | Sim-62 | Sim-63 |
| --- | ---: | ---: |
| X RMS | .038621 | .021281 |
| Y RMS | .048155 | .016469 |
| Z RMS | .003106 | .006058 |
| Distance RMS | .061807 | .027583 |
| Largest distance | .099297 | .050815 |

All 208 live observations match for body position, orientation
and playback time. All 35 inactive attachments still agree.
None of the 173 moving attachments matched exactly. Keep the same
observations as the [sim-60 walking test](sim-60.md#walking-support).
The pooled RMS distance fell from .072737 to .066912 world
units. The other three controls kept their previous results.
The observer leaves all 61 states and both checks in each of
the first three recordings unchanged.

The [URL0001 approach](../changes/2026-12-28-commander-movement.md#approach-recordings)
now recovers beat 137 and one beam entry. Agreement rises from
2,501 to 2,502 of 2,641 ordered entries. The other 127 states
from 10 through 136 and checks 50 and 100 still differ.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. The first two recordings and final4
reproduce sim-62. Only final3 reads the changed walk. Both
passes reproduce the pilot. From 12 through 58
the new walk changes 47 states and 47 entries and changes
check 50. Every change is on a previous mismatch.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout. The first final4 and second final2 each delivered
one extra copy of their last view after the cap.

The [transport and construction tests](sim-59.md#pickup-and-release)
retain 30 matches on 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

T03 and T07 still diverge at 62 and miss check 100. The new
walk is in use in both games. Both reach game over early.
Relative to sim-62, T03 gained 80 states while T07 lost
2,068. Those changes after divergence add no matching
prefix. Both reproduced the pilot on every state, check
and registration.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
