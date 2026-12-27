# Launch a cruise salvo from a stationary URS0304

A [full-capacity match](../reference/fixtures/T52/batches.json)
on Outer Beacon hit an unknown `Projectile_Left` in sim-40. The
[T113 field](../reference/fixtures/T113/method.md) reproduces that
fault on sim-42 before the first cruise projectile appears. No match
length or outcome is inferred from that warning.

## Active control

A specification reviewer verified the [T01 identities](../reference/fixtures/T01/pins.tsv),
engine revision, [T06 model selection](../reference/fixtures/T06/access.tsv)
and the [screened weapon inventory](../inventory/attachments.jsonl).
The only identified consumer of this case-sensitive name is the
URS0304 cruise rack. Its underwater launch effect requests the
selected socket before projectile creation. Failure can prevent
both firing and rack advancement. T06 exercises the front outlets.
It did not fire the cruise weapon.

An ordinary attack from Water or Sub can use a land, water or
seabed target between 15 and 256 units. It needs no upgrade, silo
round or manual missile order. One muzzle fires per event. Advance
from left to right to center and wrap, at nominal 100-tick intervals.
The two bow tubes fire in order on the same event at a nominal
20-tick interval up to 80 units. The separate manual strategic
missile uses the center point. It starts empty. Keep these decisions,
cooldowns, target selection, projectiles and damage in FAF and scfa-re.

Use the existing eight-slot level-zero URS0304. Both rise and dive
use effects on 2, 1, 0, 6 and 7 in order. Neither action supplies
a clip for moving an outlet. Rebase the two unchanged exhausts from
the new hull using the [parent rule](2026-12-27-commander-frames.md).
Keep the rest of the hull, other levels and drawing unchanged.
Require both occupied names at 1, 2, the center at 5 and the two
unused root children at 3, 4. Reject a wrong case, occupied socket,
wrong slot count or broken parent chain. Use linked inverse binds.
Check both writers.

## Physical measurements

All five points are direct hull children. Divide the displacements
by decimal 0.05 and round once to binary32. Use WXYZ, also rounded
once. Let `e = 2⁻²⁴`. Do not discard the small residuals.

| Slot | Name | Parent-local XYZ in world units | Orientation |
| ---: | --- | --- | --- |
| 0 | URS0304 | 0, −.15, 0 | 1−e, 8.4293696e−8, 0, 0 |
| 1 | Projectile_Front_Left | −.575, .1000001, 2.2500002 | Forward |
| 2 | Projectile_Front_Right | .575, .1000001, 2.25 | Forward |
| 3 | Projectile_Left | −.4375, .35, .03749999 | Up |
| 4 | Projectile_Right | .4375, .35, .03749999 | Up |
| 5 | Projectile_Center | 4.371139e−9, .409913, −.28505726 | Up |

* Forward is (1, −e, −6.145698e−16, 3.6631214e−23).
* Up is (.7071067, −.7071068, −3.6454084e−9, 3.6454075e−9).

## Required comparisons

Reuse the `40-urs0201-air-auto-34` [field, save, scenario and match](../reference/fixtures/T113/inputs.tsv)
with its two initial commanders on fire state 1. Use identity headings
and the same unit order per trial. At tick 5 place the shooter at
X 112, Z 172, then its spotter, then the army 2 target. Hold all
three at state 1. At tick 8 enable state 2 on the shooter and issue
one ordinary attack on the target. Leave the order in effect.

| Case | Shooter | Spotter | Target | Last beat |
| --- | --- | --- | --- | ---: |
| surface | Water Y 12 | UEL0105 at 102,16,62 | UEB1301 at 112,16,64 | 450 |
| depth | Sub Y 8 | UEL0105 at 102,16,62 | UEB1301 at 112,16,64 | 450 |
| bow | Sub Y 8 | UES0103 at 105,12,207 | UES0302 at 112,12,214 | 250 |

All three sim-42 recordings lack the left selector. Compare against
the ordinary private reference reader. Require all live states,
scheduled checks, army zero views, ordered entries and 5,334
registrations to match. Keep natural ending and any shutdown rows
separate. The first failed creation is at beat 10. The first failed
check is at 50. In a second observation verify the shooter layer,
outlet positions and health changes. Track creation events even
if the engine reuses an ID.

On both distant targets expect five cruise births on 10, 110, 210,
310 and 410. Each of the first four impacts removes 2,000 HP from
an initial 9,000. Expect the drops on ticks 117, 217, 317 and 417
on surface and 119, 219, 318 and 419 at depth. The third case
uses both weapons. The target starts at 51,000 HP and has 42,275
on tick 248. No script sets ammunition or health. This test makes
no prediction about a nuclear order or a moving shooter.
