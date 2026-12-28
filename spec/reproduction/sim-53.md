# Sim-53 · Experimental walkers

Both Aeon tractor arms and the stationary Cybran side guns now
match through beat 220. The moving side guns and four destruction
plumes still differ. Use this edition for private games.

## Install

```powershell
.\build.ps1 -Edition sim-53 -LocalLauncher -Output 'out\Walker Play'
.\build.ps1 -Edition sim-53 -LocalLauncher -Output 'out\Walker Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-53 'out/Walker Play/content' --exclude-root field --exclude-root maps
```

Choose a new directory. After verification run `Maps.cmd`.
Keep older installations for their recordings. The default
remains sim-32. Apply [six replacements](sim-53-changes.tsv)
after [sim-52](sim-52.md). Two models, two walks and two falls
add 1,060,892 bytes.

Two [independent builds](editions.md) agreed on all 6,299 files
(2,669,063,521 bytes). The independent installer adds
[191 runtime inputs](../reference/runtime-inputs.tsv). Its checker
accepted the kit before and after the sim-52 checker rejected
the Aeon fall. Both generated trees matched the ordinary install.
The local launcher produced the Relay Plain plan in Windows
PowerShell and PowerShell 7.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `c61e0a35c2ac3beafa9457428afd74904a2126a206bd649ba17aa723ad16aa1b` |
| Local | `63ca38dba65b98d7fe75e10e5fb11f50a09459eec55964295be41ce67fd57ce5` |
| Native | `e1cb2dc9e5921fa79f3d5b9521e4b8fe6494a14e44fe772b99c7c662d807d735` |
| Independent | `30c78fdafd31f37aa0310850e64a711091cdbd74b859d0cb114c1bb644e5f8df` |

## Movement

The [56 revised controls](../changes/2026-12-28-experimental-walkers.md)
keep the two tractor grips separate and turn each side gun on
its own supports. Both main beams keep their previous controls.
The independent walks use 22 Aeon and 29 Cybran tracks. Their
falls use the same controls. The old Cybran sequence shifted six
joints by up to three world units at the start of the fall.

Compare twenty weapon and target controls using the
[whole-cycle method](sim-52.md#movement). The root mean square
error of their means fell from 2.74867 to .00361 world units.
For their half ranges the error fell from .17879 to .01430.
These statistics exclude the repeated last pose.

In the [three short movement runs](sim-46.md#positions-during-movement)
all 208 body transforms and clocks agreed. All 35 inactive
attachments agreed. All 173 moving attachments still differed.

| Moving attachment | Samples | Earlier RMS | New RMS | New maximum |
| --- | ---: | ---: | ---: | ---: |
| UEL0301 pod 19 | 39 | .099177 | .099177 | .132547 |
| UAL0401 beam 5 | 41 | .121114 | .113488 | .151992 |
| URL0001 turret 7 | 46 | .061807 | .061807 | .099297 |
| URL0402 muzzle 35 | 47 | .031742 | .031742 | .062009 |

[Check foot contacts](../changes/2026-12-28-experimental-walkers.md#contact-checks)
separately. The previous build gave zero Land callbacks. The
revised steps give 5 on final2, 13 on final3 and 94 on spiderwalk.
Every per-foot total and sampled downward crossing count agreed.
The observer left the ordinary streams unchanged. Timing,
positions and damage from individual contacts remain unverified.

The stance test checks the steady travel speed on level ground.
Every foot stays above the floor at the sampled interpolations.
A separate check of 536 walk and 680 fall poses found no overlap
between the Cybran front legs and side gun supports. Six extreme
aim tests still pointed through the body beyond the muzzle.

## Attacks and destruction

Use the [four attacks](../changes/2026-12-28-experimental-walkers.md#attack-recordings)
and the [two kills](../changes/2026-12-28-experimental-walkers.md#death-and-wreckage)
with the [recording identities](sim-53-recordings.tsv). Compare
[ordered entries](sim-50.md#attack-recordings), states, views and
scheduled checks from beat 0 through 220. Two reference runs per
case agreed through the cap. Delivery times can vary.

| Across six recordings | sim-52 | sim-53 |
| --- | ---: | ---: |
| Exact recordings | 1 | 4 |
| Matching entries of 17,844 | 14,109 | 16,818 |
| Differing states of 1,326 | 1,010 | 278 |
| Differing views of 1,326 | 1,010 | 278 |
| Missed checks of 30 | 20 | 6 |
| Missing reference keys | 1,370 | 14 |
| Extra keys | 1,163 | 12 |

The update recovered 2,709 entries without losing a previous
match. Both grip cases first diverged at 32 before the correction.
The stationary bolters first differed at 10. The moving attack
still differs on 199 states starting at 10.

The Aeon destruction matched throughout. The Cybran destruction
first differs at 23, previously 7. The 79 differing states end at
101. The four affected projectiles are fire plumes. The launch
points at 7, 9, 4 and 29 all follow the root directly. The
contribution of root motion remains unresolved.

Count Land callbacks, wreckage and the nearby target's remaining
health around each normal kill. The observer preserved
the ordinary results on both sides. The target started at 9,000
health. The Aeon fall left 1,000 and produced one wreck after
playback finished. The Cybran fall left 5,000 and produced one
wreck during playback. Neither case registered a Land callback.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Final2 reads the Aeon model and walk.
Final3 reads the Cybran model and walk. Both passes retained
59,875 of 60,092 matching entries. The first three cases differ
on 80, 42 and 95 entries from beats 14, 13 and 12. Each misses
the check at 50. Only final4 matches through the cap.

The eleven hold-fire and aiming controls still matched. The
[23 earlier combat recordings](sim-45.md#combat-recordings)
agreed on all 107,406 entries. Each of the other groups also
retained its previous results.

| Earlier recordings | Exact | Differing states | Missed checks |
| --- | ---: | ---: | ---: |
| [Walking weapons](sim-47.md#projectile-recordings) | 6 of 11 | 219 | 3 |
| [Support commanders](sim-48.md#support-commander-recordings) | 4 of 8 | 81 | 1 |
| [Heavy walkers](sim-49.md#heavy-walker-recordings) | 4 of 6 | 87 | 2 |
| [Mobile guns](sim-50.md#attack-recordings) | 8 of 15 | 437 | 9 |
| [Cybran walkers](sim-51.md#attack-recordings) | 4 of 6 | 137 | 3 |
| [Commander approaches](sim-52.md#approach-recordings) | 0 of 4 | 164 | 2 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
None of the 229 runs read any of the six replacements.

Both long replays first differed at beat 62 and missed the
check at 100. Both ended before the cap at the same point as
sim-52. Neither read a revised file.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,558 | 8,496 | 2,258 | 170 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with a service peer and interchangeable
replays remain unverified.
