# Sim-65 · XSL0401 turning fire

The left arm now fires on time after the walker turns in
place to face a landed aircraft. Nine of 221 states still
differ, down from 55. All five checks agree. Use this edition
for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-65 -LocalLauncher -Output 'out\Turning Fire'
.\build.ps1 -Edition sim-65 -LocalLauncher -Output 'out\Turning Fire' -Verify
node spec/inventory/check-generated.mjs --edition sim-65 'out/Turning Fire/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-65-changes.tsv)
after [sim-64](sim-64.md). Only the XSL0401 walk changes.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-64 checker rejected
the new walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `a51053a988ee9326264dc52cb16c8a01c00b80d3a693469901ce18675e47d210` |
| Local | `55fcefadf79ee1861c97f6a60d44f4bb672940fa9c2aae398d889ab6b0c121e3` |
| Native | `d16d7ddf8f29bdd90631cd22c7f1fce523378e35096c34443023402ce4e17ff9` |
| Independent | `f2f9a8912479736e8f711e1a9c9b7f74c6f2b859612b995a6dbb67aa2e4f9849` |

## Aiming during a turn

Use the [stationary turn procedure](../changes/2026-12-28-stationary-turn.md)
and the [heavy walker recordings](sim-49.md). Check the
three XSL0401 attacks through beat 220. Only `giantair`
and `giantwalk` use the changed walk. All fifteen anti-air
projectiles in `giantair` already agree. The late shots are
ground fire. The aircraft has landed and the shooter's hull
turns to face it. Both arms acquire independently.

| Measure on the landing test | Reference | Sim-64 | Sim-65 |
| --- | ---: | ---: | ---: |
| Left arm acquires | 84 | 84 | 84 |
| Left projectiles appear | 88, 91 | 89, 92 | 88, 91 |
| Matching states | 221 | 166 | 212 |
| Matching checks | 5 | 4 | 5 |
| Live entries emitted | 2,254 | 2,258 | 2,254 |
| Ordered matches | 2,254 | 1,715 | 2,243 |

The walker ran its animator while turning at rest. The old
walk lifted the hands with the higher foot. Reversing the
vertical load restored both projectile launches and the
target's destruction time, even when the small pelvis pitch
was left alone. The revised walk keeps the pitch coupled to
the load and constrains the elbows to their vertical planes.

The mean position error across the 13 measured controls fell
from .00556 to .00341 world units RMS. The corresponding
half-range error fell from .03210 to .02375. The hands
oppose the lifted foot. A second change to the fore-and-aft
swing raised the half-range error to .05265 and delayed the
first hit on approach. That change is excluded.

The landing test recovers 528 ordered matches. Matching by
key alone recovers 426. Neither count loses an earlier match.
Only the two ground projectiles differ, on beats 88–96. All
later states agree. The close attack is exact. The approach
still differs on 32 states from 92 through 123 and at check
100. All three XRL0305 results agree with sim-64.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Only final4 reads the new walk.
Both passes reproduce sim-64 through the comparison window.
The second final3 run delivered one extra copy of its final
view at shutdown. Exclude it from the live comparison.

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
every state, check and registration from sim-64. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
