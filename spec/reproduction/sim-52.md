# Sim-52 · Commander movement

All four commanders now have articulated walking and construction
controls. Their first two shots on approach still differ. Use
this edition for private play.

## Install

```powershell
.\build.ps1 -Edition sim-52 -LocalLauncher -Output 'out\Leaders Play'
.\build.ps1 -Edition sim-52 -LocalLauncher -Output 'out\Leaders Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-52 'out/Leaders Play/content' --exclude-root field --exclude-root maps
```

Choose a fresh directory. Start `Maps.cmd` after verification.
Keep earlier builds for their own recordings. The default remains
sim-32. Apply [eight replacements](sim-52-changes.tsv) after
[sim-51](sim-51.md). Four models and their four walks add
259,300 bytes in total.

Two [independent builds](editions.md) agreed on all 6,299 files
(2,668,002,629 bytes). The independent installer adds
[191 runtime inputs](../reference/runtime-inputs.tsv). Its checker
accepted the installation before and after the sim-51 checker
rejected the UAL0001 walk. Both generated trees matched the
ordinary installation. Both Windows PowerShell and PowerShell 7
produced the local launch plan for Relay Plain.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `929fd779b52408735b2e0acc821bdff157fcee7c4104828a3cbe7e836d85235e` |
| Local | `c8bfc5216ef7fbb4905be97c7b61fa3aa2a655ae821e2d23df337943bcbf84a4` |
| Native | `c3dee15776ddeea2ba0173f52dc7cb02e23adf03fac2931c914b941ac5530dae` |
| Independent | `c81d1a7ee6b3fae8f778a1deed3f403591d33dc39e7b423547c93da3e5c5a773` |

## Movement

The [53 changed controls](../changes/2026-12-28-commander-movement.md)
restore the specified parents, offsets and orientations. Another
29 reviewed controls already agreed. The independent walks use
69 tracks. The legs alternate support. The Cybran boot
initially clipped the floor between keys. Lifting the sole by
.006 world units cleared the floor at the tested midpoints.

For each of the eleven [watched points](../changes/2026-12-28-commander-movement.md#animation-and-contacts),
measure the XYZ mean and half the range of each coordinate
over one encoded cycle, excluding the repeated end. Keep the
owner at the origin with identity orientation. Use the Euclidean
distance from each reviewed statistic and take the root mean
square over the eleven points, in world units.

| Statistic | sim-51 | sim-52 |
| --- | ---: | ---: |
| Mean position error | .447221 | .001896 |
| Half-range error | .040573 | .009944 |
| URL0001 beam 7 mean error | .013573 | .001635 |
| URL0001 beam 7 half-range error | .029992 | .005012 |

On the [three short movement runs](sim-46.md#positions-during-movement),
body position, orientation and playback clocks matched in all 208 observations. All 35
inactive attachments matched. All 173 walking attachments differed.
The live root mean square error of the moving Cybran beam
**increased** from .055341 to .061807 world units. No original
animation keys or sequences of reference poses were used.

## Approach recordings

Repeat the [four approaches](../changes/2026-12-28-commander-movement.md#approach-recordings)
using the [recording identities](sim-52-recordings.tsv). Compare
[ordered entries](sim-50.md#attack-recordings), states, views
and checks from beat 0 through 220. Two native reference runs
per case agreed. All four candidate runs still diverge.

| Across four recordings | sim-51 | sim-52 |
| --- | ---: | ---: |
| Matching entries of 9,912 | 9,736 | 9,736 |
| Differing states of 884 | 164 | 164 |
| Differing views of 884 | 164 | 164 |
| Missed checks of 20 | 2 | 2 |
| Missing or extra keys | 0 | 0 |

No matching entries were gained or lost. The first two shots
account for 12 differing entries per commander. The Cybran beam
accounts for another 128, from beat 10 through 137. The UEF
gun can settle into a two-tick aiming cycle. Starting the new
walk with both feet down preserved the later volleys.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Each case read its commander's model
and walk. Both passes retained 59,875 of 60,092 matching entries.
The first three cases differed on 80, 42 and 95 entries from
beats 14, 13 and 12. Each missed the check at 50. Only final4
matched throughout. Extra rows after the cap are excluded.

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

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
All 229 runs read at least one of the eight changed files.

Both long replays first differed at beat 62 and missed the check
at 100. Compared with sim-51, T03 stopped 620 states earlier
and T07 ran 468 states longer. Both stopped before their caps.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,558 | 8,496 | 2,258 | 170 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with a service peer and interchangeable
replays remain unverified.
