# Sim-54 · Scout and transport movement

The XRL0302 passenger now agrees from pickup through delivery.
The aircraft previously delivered it even though 381 simulation
states differed. The scout control still agrees. Use this edition
for private games.

## Install

```powershell
.\build.ps1 -Edition sim-54 -LocalLauncher -Output 'out\Pickup Play'
.\build.ps1 -Edition sim-54 -LocalLauncher -Output 'out\Pickup Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-54 'out/Pickup Play/content' --exclude-root field --exclude-root maps
```

Pick a new directory. Launch `Maps.cmd` after verification.
Keep older installations with their recordings. The default
remains sim-32. The [six changes](sim-54-changes.tsv) replace
two models, their walks and one fall after [sim-53](sim-53.md).
The sixth file supplies a newly observed fold. The generated
content is 189,340 bytes smaller.

Two [independent builds](editions.md) reproduced all 6,300 files
(2,668,874,181 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent check. Both generated trees agreed with
the ordinary installation. The previous edition's checker
rejected the revised scout fall. Windows PowerShell and PowerShell
7 produced the local Relay Plain launch plan.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `5671666fdc02b83b1540be57e04ac247f2fc499ea77b426cf0fe0e94fef343a2` |
| Local | `c028cda8a5754b0846e913ef9feb186360dc05c0f9555d2600e90d87f4334e8c` |
| Native | `b99cfa9012d2c6bc6bbda91412455a94a70a154a2e5f1639a0514f45a886362c` |
| Independent | `720f6ca4da4f01b6f7c3ce0bf75147c92f63c440933cdc76cb87d7b0c99fc5db` |

## Single passenger recordings

Use the [pickup orders](../changes/2026-12-28-light-walkers.md#verification)
and [recording identities](sim-54-recordings.tsv). Compare
[ordered entries](sim-50.md#attack-recordings), states, views
and scheduled checks from 0 through 420. Two reference recordings
per case agreed through the cap. Each has 421 live states, 421
views, nine checks and 3,577 entries. Ignore later advances.

On XRL0302, sim-53 used the land fallback. It lacked both
`AttachPoint` at 10 and the [fold](../reference/fixtures/T166/access.tsv)
that takes over during pickup. The first differing state is at
40. All remaining states differ and eight checks fail. The
model by itself restores some states. A walk with the corrected
parent chain alone cannot close the gap.

For the following checks, supply only the indicated replacement
files for XRL0302 over sim-53. Keep the original orders, replay
and other inputs. Repeat the full build without overrides.

| XRL0302 inputs | Differing states | Missed checks |
| --- | ---: | ---: |
| sim-53 | 381 | 8 |
| Fold only | 381 | 8 |
| Model only | 279 | 6 |
| Model and walk | 279 | 6 |
| Model and fold | 0 | 0 |
| Model, walk and fold | 0 | 0 |

The completed build recovered 382 entries without losing a
match. All 7,154 entries now agree across the two recordings.
URL0101 keeps the land fallback. Both passengers boarded and
detached once on hook 19, traveled with the aircraft and reached
the destination alive on Land. The [fold and walk have different
bindings](../changes/2026-12-28-light-walkers.md#boarding-and-release).
A separate observer checked the socket and transfer without
changing the compared streams.

## Independent movement

The scout now uses two alternating tripods and the rotating
sensor follows 0, 7 and 15. XRL0302 moves its four legs under
the torso. Its passenger socket remains on the root. Both designs
use [static controls and whole-cycle ranges](../changes/2026-12-28-light-walkers.md).
No reference keys or sequences of sampled poses enter the clips.

At steady forward speed each planted pad moves back by 4.8/300
or 3.8/600 world units per key. Check successive fully planted
keys on a level plane. At least half the pads support each walk.
In 4,904 sampled poses, all four clips cleared the ground. The
smallest gap was .005269 world units. An initial upper link
crossed a front rail on XRL0302. Narrowing the rail and changing
the taper cleared that contact. The full horizontal sweep of the
scout's sensor cleared the moving legs by at least .025.

The lower pivots are approximate. Compare the half spans of
the knee positions over a full cycle in owner coordinates.

| Pair | Reviewed Y | Sim-54 Y | Reviewed Z | Sim-54 Z |
| --- | --- | --- | --- | --- |
| Scout | .033–.039 | .029–.041 | .025–.028 | .028–.039 |
| XRL0302 front | .029–.032 | .025–.030 | .032–.033 | .034–.040 |
| XRL0302 rear | .052–.063 | .040–.049 | .041–.042 | .034–.040 |

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order 1, 1, 2,
4, 3, 3, 4, 2. Only final3 reads the two revised models and
walks. Both passes retained 59,875 of 60,092 entries. The first
three runs still differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees through
the cap.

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
| [Experimental attacks and destruction](sim-53.md#attacks-and-destruction) | 4 of 6 | 278 | 6 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
None of the 229 runs read any of the six changed files.

Both long replays first differed at beat 62 and missed the
check at 100. Both ended before the cap at the same point as
sim-53. Each loaded the revised scout model, walk and fall.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,558 | 8,496 | 2,258 | 170 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. A service peer and interchangeable replays remain
unverified.
