# Land-based anti-air weapons

Use the ordinary flak test from the [interceptor study](../reproduction/sim-44.md).
Retain the FAF 3840 private test field and the flight of UEA0107.
Use one Land shooter at (112,16,80), one airborne target at
(120,24,94) and both commanders holding fire. Spawn them after
five ticks, hold for three, then set the shooter to fire at will
and send the target across the gun toward (104,94). Compare
through beat 220, including beat 0. No forced shot, visibility
change, simulation hook or substitute movement is allowed.

| Case | Shooter | Missing selectors on sim-67 |
| --- | --- | ---: |
| arbor | URB2204 | 5 |
| battery | URB2304 | 7 |
| trail | URL0205 | 3 |
| halo | UAB2304 | 1 |
| shard | XSB2204 | 2 |
| sentry | XSB2304 | 1 |

The declaration and slot inventory identifies requests. Only
the ordinary simulation determines which are active. Require
two reference reads to agree on orders, states, views, checks
and entries. Confirm which projectiles are actually created.
Keep the aircraft's own movement and all previously matching
shots. Do not make a missing selector resolve on another unit.

A reference report can include two owner warnings from the
private synthetic input. Check the full command stream, live
checks and header before accepting that input. Require both
positive reads of the expected files and executed shots for
a claim about a firing path.

## Firing controls

Use the six weapon records in [air defense](../inventory/air-defense.json).
The specification review of 28 December 2026 used the
[T01 pins](../reference/fixtures/T01/pins.tsv) for FAF 3840
and the winning LOD0 resources. Each frame gives a zero-based
slot, parent, selector and local XYZ and WXYZ. Round to
binary32 once before composing from the parent. Keep the
sign of zero. Multiply translation by the unit's scale for
world distances. The table includes only firing paths.
Give other controls independent positions. Do not add a
Floatation attachment on the Seraphim structures.

Aim entries give yaw, pitch and reference slots. Weapon
numbers count from one. Racks give the support and an ordered
list of outlets. Check names against the declarations and
indices against the [selector review](../inventory/attachments.md).
Slot order alone cannot determine firing order. The existing
controller owns aiming, cycling, recoil and reload.

| Unit | Aim | Support and ordered outlets |
| --- | --- | --- |
| URB2204 | 1, 3, 6 | 4 fires 6 then 7. 5 fires 9 then 8. |
| URB2304 | 1, 3, 4 | 4 fires 4 to 7. 8 fires 8 to 11. |
| URL0205 | 1, 2, 6 | Weapon 2 shares 2 across four racks, firing 6, 9, 7, 8. |
| UAB2304 | 1, 9, 14 | 9 fires 14 then 13. |
| XSB2204 | 1, 3, 4 | 3 fires 5 and 6. Neither descends from 4. |
| XSB2304 | 1, 2, 5 | 2 fires 5 then 6. |

The Cybran flak turret uses two recoil supports without
displacement. On the missile launcher, the first outlet
in each group doubles as its rack. All eight outlets
descend directly from slot 3. The mobile barrel is the only
one with recoil. Its slider requests −.5 along local Z and a
return one tick later.

## UAB2304 opening

The turret carries support B05 at 8. The barrel at 9 moves
with that support. The two exits retain their local rest
rotations and translate less than one millionth of a model
unit. Root and turret remain fixed locally. Keep this path
active throughout opening. On completion of construction the
unit requests Aopen once at normal speed, without looping.
Use the [existing clock](../reference/animation-timing.tsv)
of 81 poses over 2.666666746 seconds. The private reference
recording in the halo test reads this action.

Whole-action measurements are relative to rest in unscaled
local units and degrees. SD is population standard deviation.
Other translation and angle changes are negligible.

| Slot | Change | Minimum | Maximum | Mean | SD |
| --- | --- | ---: | ---: | ---: | ---: |
| 8 | Y | 0 | .554711 | .208873 | .207198 |
| 8 | Z | −.554691 | 0 | −.208865 | .207191 |
| 8 | pitch | 0 | 35 | 13.1790 | 13.0733 |
| 9 | Y | 0 | .365880 | .182940 | .143936 |
| 9 | Z | −.398286 | 0 | −.199143 | .156685 |
| 9 | pitch | −35 | 0 | −17.5000 | 13.7689 |

Use a new folding cradle with two opposing hinges. Start
with a static model test to separate the firing path changes
from movement. Open the barrel over the middle four fifths
of the action and delay the pedestal until the first quarter
has passed. Ease both with cubic smoothstep. Use the listed
travel limits. Preserve the root, aim and exit frames. Test
each axis over the full opening and repeat all six matches.
Do not infer individual poses or aim timing from samples.

## Observed shots

Both private recordings and two unmodified and two observed
playbacks of each input agreed on 1,326 states, 30 checks,
1,326 views and 11,517 entries. All six read the shooter
and target LOD0 models plus aircraft takeoff. Each gun
launched projectiles. Only halo read a shooter action.
Count shooter projectiles separately from teleport effects.

| Case | First birth | Births | Removals through 220 |
| --- | ---: | ---: | ---: |
| arbor | 18 | 18 | 18 |
| battery | 12 | 3 | 3 |
| trail | 12 | 7 | 7 |
| halo | 12 | 1 | 1 |
| shard | 18 | 10 | 10 |
| sentry | 13 | 1 | 1 |

## Shared hinge travel

The first independent opening leaves a barrel pitch deviation
of 13.484 degrees, below the aggregate 13.769. The support
deviation agrees within .001 degree. Keep a centered opening
and give both arms the same three-quarter duration. Start
the barrel one eighth into the action. Use one quarter for
the support delay. Require each mean and deviation to agree
within .01 degree or .001 model unit. Use no individual
pose data or per-beat correction.

Keep the original generated scale and collision inputs.
Use independent structural surfaces sized for each footprint.
Attach the base to the root, the swivel to yaw, and the two
arms of the Aeon cradle to their own hinges. Terminate each
launch tube at the matching muzzle in the model's rest frame.
Reserve launch selectors for their firing function and
preserve all unrelated named attachments. Retain the
light armored chassis on URL0205. Confirm that changes
to the independent surfaces have no influence on shots.

## Sliding guides

A fixed-length brace meets its hinge only at rest. The pedestal
and barrel translate by up to .196 and .135 world units along
their respective parent-local tracks. Provide a pair of rail
guides at each hinge. Start at its pivot on each side of
the launcher and extend through the complete local travel
in the parent's frame. Attach the guide to the parent. Put
a captive pin across the moving member, centered on its own
pitch axis. Keep each pin inside the guide through opening
and at interpolated half steps. Check the lowest point of all
moving surfaces and rerun the six trials unchanged.
