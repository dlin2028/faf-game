# Sim-71 · Amphibious supports

The naval engagement matches in full. The corrected support
heights keep random draws in order while the ship sinks. Use
this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-71 -LocalLauncher -Output 'out\River Landing'
.\build.ps1 -Edition sim-71 -LocalLauncher -Output 'out\River Landing' -Verify
node spec/inventory/check-generated.mjs --edition sim-71 'out/River Landing/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [two changes](sim-71-changes.tsv)
after [sim-70](sim-70.md). Replace the URS0201 model
and the amphibious transition.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,225,537 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-70 checker rejected
the new amphibious transition. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `e5b3a63d660dd9eabada6f91719802eac20cf820daeb4ea8c962ff7606027af2` |
| Local | `8be47f7eecef936a1aa9ed6bd1908fe4363d22d71c64a9e813908e3b8b8baf46` |
| Native | `dcd9bf0137f14c66a9daff72524745651357751b81bd5cee48af7de1a81982f7` |
| Independent | `f7adc2261aec150f95fa1cf22ed85e80d090bd9ad25c87199e360db4e76084ef` |

## Waterline

Run [shoal](../changes/2026-12-28-ground-batteries.md) through beat
420. The first sinking effect reads the victim's right rear knee.
The old static mount began .0882 world units below the surface.
The [measured controls](../inventory/amphibious.json) put it
.121477 above. The two outcomes consume a different number of
random draws. See [the observation procedure and branch order](../changes/2026-12-28-waterline.md).

| Comparison | Sim-70 matches | Corrected matches |
| --- | ---: | ---: |
| Published states | 421/421 | 421/421 |
| Army 0 views | 421/421 | 421/421 |
| Ordered entries | 4,819/4,819 | 4,819/4,819 |
| Native reports | 6/9 | 9/9 |
| Native checks, diagnostic period one | 297/421 | 421/421 |
| Cached normal fingerprints in the retained window | 168/192 | 192/192 |

Checks 300, 350 and 400 recover with the model change alone.
The two diagnostics use the same isolated recording and separate
reference runs. The single-beat test compares both runs at period
one. Embedded reports are at period 50 and cannot score that test.
Use `sim_DesyncDump=1` and `sim_DesyncDumpBeat=321` for a private
diagnostic capture through 320. Keep the state recorder in its
default binary mode. Pace playback if the archive is still open
when the reader exits. Retain only comparison outcomes. The engine
records transforms as well as the state fingerprints.

Both diagnostic comparisons use the static pilot. The independent
support design and transition preserve the complete ordinary result.
The final six foot heights and the lowest points on the six skids
are within .00001 model units of the plane. The [tests](../../tests/amphibious.test.mjs)
check clearance, rigid links, the two writers, firing slots, water
comparisons and the unchanged sinking action. Shoal does not load
the land transition. The test of the transition is geometric.
Collision, sonar and movement after a round trip still need live checks.

## Reproduction speed

The independent installer keeps a completed manifest private for
the process lifetime. Every repeated use verifies all inherited
inputs again and gives the caller a separate copy. The relocated
catalog regression still tests every removed file and same-length
change. It now also checks callers modifying returned data and
changes to the field and runtime tables.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Only the third recording reads a
changed file, the URS0201 model. Both passes agree with sim-70
through the live windows.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures.
All eleven aiming and hold-fire controls still agree.
All [nine battery recordings](sim-70.md#firing-trials) keep
their published results. Shoal now agrees completely, bringing the
total to 65 full matches in 94 combat recordings. The two Aeon
guns still differ on 78 projectile states and one scheduled check.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-70. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
