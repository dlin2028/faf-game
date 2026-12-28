# Sim-51 · Two Cybran walkers

The stationary three-rocket attack now matches. The two
approaches still diverge. Use this build for private play.

## Install

```powershell
.\build.ps1 -Edition sim-51 -LocalLauncher -Output 'out\Outrider Play'
.\build.ps1 -Edition sim-51 -LocalLauncher -Output 'out\Outrider Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-51 'out/Outrider Play/content' --exclude-root field --exclude-root maps
```

Use a fresh directory and start `Maps.cmd`. Keep older builds for
their own recordings. The default remains sim-32. Apply the
[seven replacements](sim-51-changes.tsv) after [sim-50](sim-50.md).
One model, two independent walks and four falls add 158,836 bytes
in total. The XRL0404 model stays in the FAF package.

Both [independent builds](editions.md) reproduced all 6,299
generated files (2,667,743,329 bytes). The independent installer
adds [191 runtime inputs](../reference/runtime-inputs.tsv). Its
checker accepted the installation before and after the sim-50
checker rejected the DRL0204 fall. Both generated trees also
matched the ordinary installation.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `b4d9fecda2c4b2905d7445c6e148c478c528ac85f31111ce21c14ec5729bb5f7` |
| Local | `ceddfe777a18eaf5f843d25b995afe9913c138dbc42b9c185e346ff638e9fed6` |
| Native | `f781b7376448b13899ecefed515f2a0d5ada821c585e8b570ab1dd80950eb98f` |
| Independent | `a503f3d5a47fb93e6c56b3206bae2720f752d7ad1901fd38b63fc46c42d432db` |

## Attack recordings

Use the [six attacks](../changes/2026-12-28-cybran-walkers.md#attack-recordings)
and [recording identities](sim-51-recordings.tsv). Two independent
server runs per case agreed on the admitted results. Compare the
[ordered live entries](sim-50.md#attack-recordings), views, states
and scheduled checks from beat 0 through 220.

| Six recordings | sim-50 | sim-51 |
| --- | ---: | ---: |
| Exact | 3 | 4 |
| Differing states of 1,326 | 241 | 137 |
| Differing views of 1,326 | 241 | 137 |
| Missed checks of 30 | 5 | 3 |
| Matching entries of 16,629 | 15,703 | 15,959 |
| Different digest for the same key | 637 | 396 |
| Missing keys | 289 | 274 |
| Extra keys | 173 | 153 |

Separating the three DRL0204 outlets and correcting their parents
cleared all 71 differing states in the close attack. The model
alone reduced the approach differences from 45 to 17 states.
The new walk left 16, covering the first three rockets from
128 through 143. All five scheduled checks match in this approach.

XRL0403 retains three exact recordings, on land, against an
aircraft and on the seabed. In the approach the discrepancy starts
at 56. Differing states fell from 125 to 121. All three check
failures remain. The enemy contact disappears at 144, six ticks
late. The earlier walk lost that contact at 148.

[Foot contact counts](../changes/2026-12-28-cybran-walkers.md#tracking-and-contact-counts)
now agree on every foot. A passive counter confirmed the total
of ten without changing any live comparison. Tracking still starts
six times against seven observed on the reference. All 20
projectile histories differ. This case gained 12 matching live
entries and lost 13. Across all six attacks the build gained 269
and lost those 13.

The [hinge correction](../changes/2026-12-28-cybran-walkers.md#knee-alignment)
left all six live histories unchanged. The 59 independent launcher
parts stayed connected at zero and 45 degrees of elevation across
all encoded walk poses. The lowest shoe cleared level ground
by .00395 world units or more. Uneven terrain, interpolation,
transport and live death behavior remain unverified.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes retain 59,875 of 60,092
matching entries. The first three cases differ on 80, 42 and 95
entries starting at beats 14, 13 and 12. Each misses the check
at 50. Only final4 matches throughout. Only final3 reads changed files,
the launcher model and both walks. Extra rows after the cap do
not enter these counts.

All [23 earlier combat recordings](sim-45.md#combat-recordings)
still agree on 9,163 states and views, 204 checks and 107,406
live entries. All eleven aiming and hold-fire controls match.
The [eleven walking weapon cases](sim-47.md#projectile-recordings)
retain six exact matches, 219 differing states and three missed
checks. URL0107 still fires one beat late on approach.

The [support commander cases](sim-48.md#support-commander-recordings)
retain four exact matches, 81 differing states and one missed check.

All [six heavy walker results](sim-49.md#heavy-walker-recordings)
hold, with four exact, 87 differing states and two missed checks.

The [seven mobile guns](sim-50.md#attack-recordings) retain
eight exact recordings out of fifteen. The remaining cases
differ on 437 states and nine checks.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matches 228 of
229 recordings. Only `matrix-ai-techcheat` differs, on 152 states
from beat 399 and four checks from beat 400. None of these 229 runs
read a changed file.

Neither long replay read the changed files. Both first diverge
at beat 62 and miss the check at 100. Each stops at the same
point as sim-50. T07 reached the cap on sim-46.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 9,178 | 9,116 | 1,638 | 182 | 33 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,946 | 4,866 | 1,482 | 97 | 30 |

## Full game on sim-50

Run the [first T52 batch](../reference/fixtures/T52/batches.json)
on sim-50 with seed 4165. The eight AI seats on Outer Beacon
finished at beat 34,435. Team 2 won. Playback matched all
34,436 live states, 689 checks, 689 replay reports and eight
army outcomes. It produced two extra states. Each process
logged 577 warnings, including 545 script faults. Most faults
involved discarded objects. Missing AI methods remain unresolved.

The match input was identical to the [earlier sim-43 run](sim-46.md#earlier-full-game).
Team 2 also won that game, but the histories differ from beat 62.
This result establishes same-build playback on the independent
A29 field only. Playing with an ordinary FAF 3840 service peer
remains unverified.
