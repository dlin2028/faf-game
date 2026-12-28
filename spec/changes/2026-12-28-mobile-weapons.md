# 28 December 2026 · Mobile weapons, deployment and transport

Apply the [V2 contract](../v2/README.md) after sim-75. Change two
detailed models and 31 actions. Leave the earlier editions, maps,
clocks, targeting, ammunition, recoil and random draws alone. The new
[measured inputs](../v2/actions/) come from the FAF 3840 specification
review of the selected paths on 28 December. They describe simulation
points and contributing parents only. Use independent surfaces and
support motion. Keep the registered model or retained FAF input for
every other unit.

## Controls

Each action specifies its model, clip, scale, clock and ordered
controls. The control list for the carrier supplements the existing
cargo layout. Each rest pose is unscaled local XYZ followed by WXYZ.
Channel arrays hold binary32 values at every integral phase from
zero through the last sample. Preserve signed zeros and unequal
endpoints. A scalar holds an active value. Null leaves the slot
unbound. Merge identical shared contributions once.

Validate each path against the active model, including case, slot,
parent, signed rest and endpoint membership. Reject duplicate slots,
unrelated paths, conflicting shared controls, a missing contribution,
bad clock, invalid rotation, nonfinite value or wrong sample count.
Replace independent channels of the same name in place and add
missing active channels once. The native animator interpolates,
composes relative to bind and applies the display scale. Keep Lua
XYZW separate from the scalar-first rotation below.

## Weapons and target points

Use the corresponding unit record for each walk. Use the action
suffix when a unit has multiple records. Keep the model unchanged.

| Unit | Required behavior |
| --- | --- |
| DRL0204 | Follow the three siblings 22, 21 and 20 under 13. |
| UAL0303 and URL0303 | Carry 17 and the two tips 23 and 22 through the moving parents without direct tracks. |
| XAL0305 and XEL0305 | Follow the complete muzzle path to 17 and 13 respectively. |
| XRL0403 | Use the XRL0404 model, moving root and four target hips. Leave the eight gun points and targets 13 and 42 inactive. |
| XSL0202 | Follow both 14 and 13 through the shared torso. |
| XSL0304 | Use 0, 1, 4, 9 and 13 for walking and deployment. Let the engine hold or reverse the deployment. Socket 12 inherits from 1. |
| XSL0401 | Merge the target record with the four weapon paths. Preserve the two hip paths. |

Recompute the independent lower links at the measured knees.
For XRL0403 project each footprint onto the reachable circle at its
intended height. For XSL0401 solve the two remaining links at the
prior stance and lift heights, limiting stride to their reach.
Keep the alternating order and one downward crossing of .1 per
foot in a cycle. Check markers on the retained XRL0404 body.

### URL0402 and the three openings

Share the existing root on URL0402 A001. Keep the center
0 → 1 → 10 → 35 and both lower supports. Add routes 2 → 11 → 36
and 3 → 12 → 37 under 0. Preserve all 135 samples. For A005 use
171 nonlooping samples. Use the death plume controls on 0, 7, 9
and 4 and leave 29 unbound. Fit the six independent feet to the
sliding footprints from the new knees, preserving segment lengths.
Keep the native plume offsets, spawning schedule and death logic.

For UAB2301, UAB2303 and UAB2304 use nonlooping openings of
51, 71 and 81 samples at 30 intervals per second. Hold the final
pose. Follow 14, 11 and the pair 14 and 13 respectively. Preserve
the UAB2303 root correction and the separate rack 7 under 6.

## Passengers

Use the measured fold only for UAL0001, UAL0301, UEL0001 and
UEL0106. The first 15 samples after zero change root Y and, on
the first three, Z. Keep AttachPoint passive and leave the missing
left and right UEL0001 names absent. Preserve the half-second
pickup delay and the native releases after detachment.

For the seven longer differences use these additional actions.

| Unit | Fold | Release |
| --- | --- | --- |
| URL0001 | Drive 0 → 2 → 7 and inherit 18 under 0. | Use the same paths. |
| XSL0001 | Inherit 1 and bind 3 and 18. | Also bind 1. |
| DRL0204 | Move 0, 1 and 7. Inherit 19. | Use the same paths. |
| XSL0301 | Bind 0, 1, 2 and socket 12. | Use the same paths. |
| UEL0303 | Drive 0 and inherit 22. | Reuse the fold in reverse. |
| XSL0202 and XSL0304 | Follow their own ordered parents of 12. Inherit 12. | No separate release load. |

Keep the native attachment time and transport selection. On these
seven recordings the first changed passenger body is published at
beat 40. URL0001's beam already reads the moving turret on script
tick 36, corresponding to published beat 35. Compare earlier pickup
positions with the preceding body frame. Preserve independent tracks
outside these routes.

## UEF mobile gun and transport

Use the [V2 action rules](../v2/README.md) and the pinned
[T03](../reference/fixtures/T03/pins.tsv) recording. The
28 December comparison against the sim-75 inputs identifies two
separate differences. The intervening states match.

### UEL0203

Six volleys start at beat 7,702 with three beats between
pairs. They account for all 38 unequal entries through 7,720.
Use [these signed model controls](../inventory/riotgun.json).
They give slot, parent, name, local XYZ and local WXYZ. Keep
binary32 precision, including the root. Apply .09 scale to
translations. Drive yaw on 1, pitch and slide on 2, launching
from 8 then 9. Preserve exhausts 3 and 4, AttachPoint 5 and
wakes 6 and 7. Only the first three slots carry skin weights.

Use a short pair of tubes with a shared elevation bearing and
keep the independent ground chassis. Let the engine slide the
whole barrel. At the first volley it is at rest. Later muzzle
positions include about .0015 world units along local forward.
The comparison found no action load. Check both shots at each
volley and all 120 slot positions and directions across the
two providers.

### UEA0104

The earlier carrier fired the rear gun at 8,361. The reference
fired the front gun at 8,362. The target points and carrier
body match. At script tick 8,358 the rear heading first differs.
Both new ancestors move with the body. Connect the rear weapon
and engine cluster through Char04 on 1, the front cluster
through Char01 on 4. In particular preserve the negative Y
rotation component on slot 10. It points the rear gun backward.

| Use | Ordered routes from root 0 |
| --- | --- |
| Rear lower | 1, 10, 36, 70 |
| Front lower | 4, 30, 42, 75 |
| Rear upper | 1, 5, 31, then 66 or 67 |
| Front upper | 4, 27, 39, then 71 or 72 |
| Rear exhausts | 1, 8, 34, 68 and 1, 9, 35, 69 |
| Front exhausts | 4, 28, 40, 73 and 4, 29, 41, 74 |

The [carrier supplement](../v2/actions/uea0104.json) uses V2
channels and unscaled parent-local units. Use it with the
[retained transport](../inventory/uea0104-transport.json).
Keep all 76 slots and their selectors except the four unused
placeholder names at 34, 35, 40 and 41. Replace those with the
measured pivots. Keep the unchanged root, slots 2 and 3, the
hooks and their takeoff controls. Reject disagreement on shared
controls. Use .059 display scale. Preserve all 37 takeoff
samples over 3.5999999046325684 seconds.

Hold the 25 observed active contributions, including 0, 2 and
3, at their prescribed inputs. Replace the four former engine
motions. Keep the lower guns unbound through their exits beyond
1 and 4. The existing absolute root Y contribution remains
10.030536651611328. The correction on 4 is smaller than one
millionth of a model unit. Keep the precise sign and magnitude.

Compare all 286 world positions and signed directions measured
between script ticks 8,355 and 8,365, the first projectile at
75, and native check 8,400. Rerun the transport trials and
verify earlier editions separately.

## Independent carrier surface

Keep the fuselage, doors, payload fittings and lower detail.
In the detailed hull, center the four yaw rings at 5, 10, 27,
30 and aim their barrels from 31, 36, 39, 42 to their own
muzzles. Draw both upper tubes. Use 70 as the endpoint of
the rear lower tube even though it lies behind its pivot.
Skin each tube to the elevation bearing. Use the four engine
pivots and exhausts to position pods on short supports.
Keep the outlets free of skin weights. Check all six bore
ends in model coordinates and both serialized models.

## T03 observations

The [launch observations](../v2/data/mobile-launches.tsv) are the
screened reference side. Read space-separated binary32 words in
big-endian hex, except for decimal script ticks, slot indices and
the inferred slide distance in world units. Start at the body
XYZ and WXYZ. For UEL0203 apply the single heading and pitch.
For UEA0104 read four pairs in front lower, rear lower, front
upper, rear upper order. Use heading on local Y, negative pitch
on local X and translate along the tilted barrel. Compare each
listed slot's world XYZ and forward XYZ. The two ground outlets
share the same body and aim. They appear together once per volley.
Each launch gives the slot and first observed projectile XYZ and
velocity XYZ at the next script tick. A dash means no launch.
Subtract velocity to recover the measured muzzle position. No
observation rows enter a game or a build.

## Verification

Compare signed samples after both writers. Test the unbound paths,
held samples, active siblings, terminal samples and earlier editions.
Recheck the ordinary four T114 recordings twice, both long games,
all combat and transport cases, aim controls, construction and T04.
Check every live state between scheduled reports. Record missing
and extra observations separately. The original map for T03 remains
a private input to that comparison.
