# Small Cybran walkers and transport sockets

## Scope

[T06 final3](../reference/fixtures/T06/access.tsv) reads URL0101
and XRL0302 at level zero and plays both walks. The death clip
on URL0101 is a presence check there. [T03](../reference/fixtures/T03/access.tsv)
and [T07](../reference/fixtures/T07/access.tsv) read it. The
[passenger test](../reference/fixtures/T166/access.tsv) also
loads one previously unobserved transport action. Keep
the lower detail files, textures and engine unchanged.

The 28 December specification review checked the T01 provider
pins, T06 and [T16 queries](../reference/fixtures/T16/model-queries.tsv),
the FAF 3840 unit and movement rules and the pinned scfa-re
position, rotation and animation controllers. It reported static
control measurements and whole-cycle aggregates. Use independent
hulls, leg dimensions, foot targets, walks and a scout fall.

Read [the two layouts](../inventory/light-walkers.json) as
slot, parent, selector, local XYZ in world units and WXYZ.
Divide XYZ by the decimal scale before rounding to binary32.
Round WXYZ directly. The six measured controls are 0, 7 and 15
on URL0101 and 0, 1 and 10 on XRL0302. All 42 components survived
the reviewer's binary32 round trip. Rows with `Lug` names and
all `feet` values describe the new design. The feet are pad
centers in owner space. Positive Z is forward.

## Controls

URL0101 needs 16 slots. Link the spinner through 0, 7 and 15.
Construction starts a continuous local Y rotation at positive
90 degrees per second. Initial and target speed agree, with
acceleration 5 degrees per second squared. The engine adds this
rotation after the local joint orientation. Keep both 7 and 15
at local rest during walking. Keep the root as the land effects
anchor. The tracker has no damaging muzzle. Leave `AttachPoint`
absent for the [transport fallback](../reference/fixtures/T16/control-queries.tsv).

Use three legs per side in front, middle, rear order. The first
three upper pivots are on positive X. The others are on negative
X. Each lower pivot follows its own upper at an index seven
higher. Give 14 a separate forward instrument. The old model has
four legs and attaches the spinner to 0.

XRL0302 needs 11 slots. Keep root 0 fixed. Carry the moving
body on 1, with two legs per side in rear, front order. Use
the positive X pair first. Each lower pivot follows its upper
at an index four higher. Place the unskinned transport socket
`AttachPoint` at 10 directly under 0. The walk looks for
`Attachpoint`. That name must remain absent. Bind ten channels
and leave the socket passive.

The completed unit's suicide action requests EMP damage of 1,100
within 6.5 world units and a two second stun within 7 on eligible
enemy ground mobiles. Both centers follow the entity. Leave the
existing death and ring controllers in charge. Neither walker
registers a footfall or planting controller.

## Independent movement

Use the existing 30 Hz clocks and repeat the first pose at the end
of each walk. The stopped state releases the walk. Travel in
either direction uses forward playback with the forward speed
divisor. Leave playback rates to the engine.

| Walker | Frames | Seconds | Rate | Forward limit | Reverse limit |
| --- | ---: | ---: | ---: | ---: | ---: |
| URL0101 | 61 | 2 | 10 | 4.8 | 4.8 |
| XRL0302 | 111 | 110/30 | 20 | 3.8 | 5 |

Compare the mean and half the peak-to-peak difference over a
cycle excluding the repeated end. Use local displacements from
rest in world units and relative yaw, pitch and roll in Y, X, Z
order in degrees. Both heights and pitches cross above the middle
of their range twice. Choose the relative timing independently.

| Joint | Mean XYZ | Half span XYZ | Mean angles | Half span angles |
| --- | --- | --- | --- | --- |
| URL0101 0 | −.001207, .01240, −.01902 | 0, .01240, .007923 | 0, 2.857, 0 | 0, 7.413, 0 |
| XRL0302 1 | −.01149, .003656, .04007 | 0, .02080, .02838 | −.0159, .4329, .02649 | 2.053, 3.912, 2.931 |

Use alternating tripods on the scout and diagonal support on
the four-legged walker. Solve both links to place the round pad.
Match the steady ground travel during support, then bring each
raised pad forward with continuous velocity. Use two steps per
leg in a cycle to keep the reach within the link lengths. Keep
at least half the pads supporting the body. The review found
these approximate half spans at the lower pivots in owner axes.
Report the independent result separately.

| Pair | Y | Z |
| --- | --- | --- |
| URL0101 | .033–.039 | .025–.028 |
| XRL0302 front | .029–.032 | .032–.033 |
| XRL0302 rear | .052–.063 | .041–.042 |

For the scout's fall keep all 16 channels. Lower the body and
fold out the legs once in 15 intervals over .5 seconds. The
controller waits for completion at rate 1. Keep joint lengths
and protect the ground plane.

## Boarding and release

Load [the fold](../reference/fixtures/T166/animation-timing.tsv)
from `/units/xrl0302/xrl0302_afold01.sca`. Four reads on the
two admitted native recordings identify `units.scd` as provider.
Its T01 pin held. One full action has 61 frames in two seconds.
Use version 5, precedence zero, no speed binding and no loop.
The existing controller waits half a second before starting it.
The simulation converts that delay to six ticks. Detach reloads
the action before requesting rate −1. At the pinned revision
reloading starts at zero. A reverse request there completes
immediately. Do not add a separate reverse action.

All eleven names resolve, including `AttachPoint`. Hold 0, 1 and
10 at local rest throughout the fold. Keep the remaining local
translations fixed. Design the independent leg rotations to raise
the pads and tuck them alongside the body. Keep both the inner
and outer link lengths. A passive socket should follow the root
when walking and when the fold takes control. Compare the socket
alone and with the fold to isolate any change in transport.

## Verification

Reject renamed, reordered or disconnected controls, count changes,
misspelled sockets and inconsistent durations. The skin palette
size and each vertex index must be integers. Reject negative and
out-of-range indices and any skin weight on passenger slot 10.
Check the mesh
and animation writers independently. Test clearance at keys and
between them and check motion at the socket with the owner fixed.
For adjacent fully planted keys, reverse the bind rotation before
applying the current joint rotation to the pad offset. Require
constant X and a Z decrease of forward speed divided by the rate
and by 30. Allow .00001 world units for roundoff.

Use the [T113 pickup](../reference/fixtures/T113/method.md) with
a UEA0107 and one passenger at a time. Use seed 9821. Keep both
armies on hold fire. After five ticks place the aircraft at
(112,25,80) and the passenger at (112,16,84) on Land. Use
XRL0302 for `foldride` and URL0101 for `scoutride`. Wait five
ticks and submit the passenger's load order. Request unload at
tick 200 toward (160,16,96). Verify one attach and detach each
on `Left_Attachpoint_sml_02` at 19, travel while loaded and
delivery alive on Land without a parent transport. Compare the same native recording on
both builds through beat 420. Check all live states, scheduled
checks, ordered entries and views. Confirm [T114](../reference/fixtures/T114/method.md),
the two longer games and the earlier combat results separately.
A selector hit alone does not establish a transport outcome.
