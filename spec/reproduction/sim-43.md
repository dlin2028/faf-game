# Sim-43 · Submarine launchers and carrier targets

Six stationary-weapon replays went from zero complete matches to six.
The [opening comparison](#ordinary-replay-test) is unchanged at 217
differing entries. This candidate does not establish unmodified
peer or lobby compatibility.

## Install

```powershell
.\build.ps1 -Edition sim-43 -LocalLauncher -Output 'out\Tide Play'
.\build.ps1 -Edition sim-43 -LocalLauncher -Output 'out\Tide Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-43 'out/Tide Play/content' --exclude-root field --exclude-root maps
```

Use a fresh folder. Start `Maps.cmd` in that installation. Omit the
launcher flag for historical playback. Use `-NativeLauncher` for
adapter tests. Both the Windows PowerShell and PowerShell 7 plans
passed. Keep the same edition and profile when verifying.
These builds have 6,501 files each. No additional original game
installation file is required.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `256e7bd901763c2ab30363aa1024f67ac48fe399f625ded35be197f8bad99d74` |
| Local | `4fdab0cb70781dd65fd5a28df61030cbcdcf36f6894ead671a04c642fc91859a` |
| Native | `55c0811322b5e69db2f91ddd6d62c72990c66513e5c27b20d42cfcfe29d18159` |
| Independent | `148d7ff7362a2faea2ff433b43ad81d0614eefc84c3d3877a1ad1691b3504b6f` |

The [independent procedure](editions.md) now generates 1,436 models,
267 animations, 3,554 non-map textures and one wreckage definition.
Include the 61 independent fields and initialization. Two isolated
runs reproduced [the four changes](sim-43-changes.tsv) and all other
paths, totaling 6,296 files and 2,667,622,125 bytes. The alternate
installation adds [191 inputs](../reference/runtime-inputs.tsv).
The sim-42 verifier rejected it at the carrier model. The sim-43
verifier accepted it before and after this check.

## Why the first shots changed

* The [URS0304 cruise effect](../changes/2026-12-27-cruise-rack.md)
  requested the absent left port before creating the first projectile.
  Both long trials now wrap the rack after its center launch. The bow
  trial also fires both front tubes. Damage rises from 4,860 to 8,725.
  The target has 42,275 HP at tick 248.
* [XSS0304](../changes/2026-12-28-submarine.md) uses three distinct
  torpedo ports. It fires 20 times from either layer. Only the two
  Water trials [read](../reference/fixtures/T136/access.tsv) the new
  [half-second deployment](../reference/fixtures/T136/animation-timing.tsv).
  It uses an independently authored smoothstep between the stowed and
  firing controls. Intermediate motion was not compared.
* In `flak`, the first candidate hit the right final health but fired
  one beat late. With only the new shooter and action over the fixed
  reference, the first pair appeared at 110 and all six checks agreed.
  Substituting only the sim-42 UAA0310 model moved it to 111 and
  reproduced all 113 remaining differing states, 340 entry keys and
  three failed checks. Changing the [six carrier targets](../changes/2026-12-28-carrier-targets.md)
  restored the pair at 110 and every later shot. Existing docking
  controls, gun rules and cooldowns stayed in place.

Join [the six rows](sim-43-recordings.tsv) to the linked cases by
trial name. The private reference server used scfa-re, the pinned
FAF 3840 inputs and the independent T113 actor field. Repeat the
ordinary reader at focus −1 with army zero packet observation.
Check the recording and ordinary script identities, actual reads,
all 5,334 registrations and every row through the stated beat.
Run the separate health and port observer against the same recording.
Count entry keys by beat, kind and ID, including missing and extra
keys. Compare the ordered rows as well. Separate shutdown output
from the live interval. No replay or original model enters the build.

The installed package agrees with the reference on 1,906 live states,
44 scheduled checks, 1,906 army views and 27,178 ordered entries.
Sim-42 had 1,746 differing states, 36 failed checks and 9,952
differing keys on these recordings. A matching final health alone
would have missed the firing delay.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order 1, 1, 2,
4, 3, 3, 4, 2. The first field reads none of the changed inputs.
The others read UAA0310, URS0304 and XSS0304 respectively. None reads
the new opening. Each live stream agrees with its sim-42 control
through beat 60. Run 8 had one extra packet after the live interval.

| Case | Differing entries | First beat | Actor |
| --- | ---: | ---: | --- |
| final1 | 80 of 15,530 | 14 | UEL0301 pods |
| final2 | 42 of 15,036 | 13 | UAL0401 beam |
| final3 | 95 of 17,102 | 12 | URL0001 and URL0402 beams |
| final4 | 0 of 12,424 | — | None |

The seven [aircraft attacks](sim-41-recordings.tsv) and all 19
[carrier controls](../reference/fixtures/T82/regression-cases.tsv)
retain their exact reference comparisons. The latter cover 3,659 live
states, 88 checks and 54,995 entries. Four attacks and 18 carrier
cases read the changed model. The [attachment comparison](../inventory/attachments.md)
now has 79 missing names confirmed present in the reference and 20
absences common to both. The [tree transfer](../changes/2026-12-27-child-roots.md)
did not improve the 54 map starts. Keep the sim-42 trees. See
[sim-42](sim-42.md#longer-runs-and-regressions) for the earlier
opponent and longer game results.
