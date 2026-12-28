# Sim-60 · Stabilized pod mount

On final1 the UEL0301 pod moves closer to the measured position.
Root mean square distance fell by 34.6%. All 39 moving samples
still differ. No additional recording reaches full agreement.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-60 -LocalLauncher -Output 'out\Support Walk'
.\build.ps1 -Edition sim-60 -LocalLauncher -Output 'out\Support Walk' -Verify
node spec/inventory/check-generated.mjs --edition sim-60 'out/Support Walk/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-60-changes.tsv)
after [sim-59](sim-59.md). The only change to generated content
is the UEL0301 walk.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,395,385 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-59 checker rejected
the new walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `f850902612066863f20b7a1e6b2ef417f6d70ecd3cf9d6493458e63d0b97661a` |
| Local | `15f7c6ae218371b772b2bfcfde4ec658822463fa6a97b6b7e237e03ec2956ee3` |
| Native | `5f2298ad48fc59aed6db7e7031024715835f8d82525eeb2ccdc2378a4dae7e57` |
| Independent | `499b5277f76af8e442fca9ac46e0daa66e5b72c6e275b052936f3b64b22b8d6d` |

## Walking support

Use the [support balance design](../changes/2026-12-28-support-balance.md)
on the same model, with the same 16 tracks. The first design
tilted the full upper body and left the nested child different
for seven further updates after the walk. Stabilizing the dock
while moving the shoulders and head around it recovered those
updates. The two feet stay within 0.000001 world units of
their earlier positions at the authored keys.

Compare the three points in model axes over a complete cycle.
Root mean square distance between measured and generated means
fell from 0.069346 to 0.000412 world units. The same calculation
for the half ranges fell from 0.014556 to 0.003401. These are
whole-cycle statistics. They cannot establish a match at any tick.

Use the [four movement cases](sim-53.md) on final1 through
final3. Repeat with and without the observer. Both delivered
61 states and two checks per recording, identical within each
pair. Body and clock agreed with the reference at all 208 samples.

| Model | Slot | Inactive matches | Moving matches | Moving RMS | Peak |
| --- | ---: | ---: | ---: | ---: | ---: |
| UEL0301 | 19 | 13/13 | 0/39 | .064876 | .074871 |
| UAL0401 | 5 | 11/11 | 0/41 | .113488 | .151992 |
| URL0001 | 7 | 6/6 | 0/46 | .061807 | .099297 |
| URL0402 | 35 | 5/5 | 0/47 | .031742 | .062009 |

On the moving pod the earlier RMS distance was 0.099177 world
units and the peak was 0.132547. X and Z improved. Vertical
RMS increased from 0.005044 to 0.006679. None of the other
three walks changed.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Only final1 used the new walk.
The changes affect 39 states between beats 14 and 52
compared with sim-59. All previously matching entries still agree.

Both passes match 59,875 of 60,092 entries. The first three
recordings differ on 80, 42 and 95 entries from beats 14, 13
and 12. Each misses check 50. Only final4 matches through
the cap. Second passes on final1 and final3 delivered one and
three further views after the cap, respectively.

The [transport and construction tests](sim-59.md#pickup-and-release)
retain 30 matches on 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Both longer recordings agree with sim-59 on every delivered
state, check and registration. Neither read the replacement.
Both still differ from the reference at beat 62 and miss
check 100. They end early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,534 | 8,472 | 2,282 | 169 | 46 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
