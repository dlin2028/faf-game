# Fire from the aircraft's own controls

On [sim-40](../reproduction/sim-40.md) both sides of UAA0310 acquire
aircraft but fail to launch. The first missing outlet interrupts
each weapon. The same fault stops three torpedo bombers. Restore
only the functional frames below. Keep the independent art, clips,
weight assignments and engine targeting and damage rules.

Two specification reviewers checked the [T01 archive identities](../reference/fixtures/T01/pins.tsv),
[T06 provider selection](../reference/fixtures/T06/access.tsv),
the selected level-zero firing and target points, the active FAF 3840
weapon conditions and projectile definitions on 27 December 2026.
The four models come from the original unit archive. The selected
definitions come from FAF. The consumers are the pinned scfa-re
aim and pose controllers, target acquisition and projectile creation.
Use the [binding convention](2026-12-27-attachment-frames.md) and
[case-sensitive selector identities](../inventory/attachment-reference.tsv).
No firing animation or recoil changes these local frames.

## Carrier

Use the 34-slot independent UAA0310 model. Move the existing neutral
support at 4 to the root, retaining its zero local position and WXYZ
rotation (1−2⁻²⁴, 8.42936956e−8, 0, 0). Parent 13, 14 and 15
directly to that root. Keep all three [prior local poses](../reference/fixtures/T82/README.md).
This leaves 4 free to turn independently of the beam and aircraft.
Keep 18–23 attached to 0. Apply the existing 0.04 scale once.

Read [the firing constraints](../inventory/flight-constraints.json)
in the order below. Each azimuth is under 0. Its elevation child
is six slots later. Parent the aim point and all outlets on that row
to the elevation. Keep the independent hinge name at 9. The declared
`Right_Turret01_Barrel03` is absent even on the reference. Do not alias it.

| Weapon | Base yaw in degrees | Azimuth | Aim | Outlets in order |
| --- | ---: | ---: | ---: | --- |
| SonicPulseBattery1 | −135 | 4 | fixed | 29 |
| SonicPulseBattery2 | −45 | 6 | fixed | 33 |
| SonicPulseBattery3 | 135 | 1 | fixed | 24 |
| SonicPulseBattery4 | 45 | 3 | fixed | 28 |
| AAFizz01 | −90 | 5 | 30 | 31, 32 |
| AAFizz02 | 90 | 2 | 26 | 27, 25 |

The six azimuth and elevation rows pair with four fixed rows and
two tracking rows, respectively. Keep `Harmonic_Muzzle01` and
`Harmonic_Muzzle02` at 16 and 17 as direct root children in depth
order. Let f round to binary32. For each origin, aim and outlet XYZ
in gameplay units, store f(component / f(0.04)). A three-value trim
gives WXYZ (1, x/10⁶, y/10⁶, z/10⁶). A tracking row shares that
trim across its three children. For four components multiply the
base on the right by (1+w/10⁶, x/10⁶, y/10⁶, z/10⁶) in Hamilton
order. The azimuth base is (cos(a/2), 0, sin(a/2), 0) for yaw a
in radians. The two depth bases are (0,0,h,−h) and (h,h,0,0)
with h = √0.5. Evaluate in binary64 and round each result once.
Preserve small norm differences. Recompute neutral inverse binds.

Only AAFizz uses the turning controls. Yaw and negative X pitch
act after their respective rest rotations. The zero-delay salvo
uses both outlets. When neutral the first and second Z offsets
should be about −0.296 and +0.305 on the left, −0.458 and +0.421
on the right. Keep the four other air stations fixed. Both
underwater weapons release one charge from rest per nominal
40 ticks. Keep the downward beam on 13.

## Torpedo aircraft

The following local positions are already in model units. Use
uppercase unit IDs at 0 with no parent. All listed children have
parent 0. Round each component to binary32 and apply the stated
unit scale once. The root rotation is (1−2⁻²⁴, 2⁻²⁴, 0, 0).
Root positions are zero except XSA0204 at
(0.000133141875, 0, −0.543954849).

| Aircraft | Scale | Slot and selector | Local XYZ | Rotation |
| --- | ---: | --- | --- | --- |
| URA0204 | 0.08 | 3 TorpedoL | −3.97401547, 0.422476888, 0.362172335 | A |
| URA0204 | 0.08 | 2 TorpedoR | 3.97388577, 0.422477126, 0.362172216 | A |
| XSA0204 | 0.09 | 5 Torpedo | −0.762869477, 0.873105049, 6.09616470 | B |
| XAA0306 | 0.031 | 1 Torpedo_Muzzle | 0, 0.485630035, −12.7767525 | B |
| XAA0306 | 0.031 | 4 Exhaust | 0, 4.93617916, −19.6264648 | C |

* A is (0.707106709, 0.707106829, 1.06770180e−7, −1.23634493e−7).
* B is (0.707106888, 0.707106650, 0, 0).
* C is (2.38418551e−7, 1.94707241e−7, 1, 1.94707241e−7).
  This is a target point only.

An uninterrupted salvo uses 3,2,3,2,3 at 0.2 second intervals,
5,5 at 0.1 seconds or six releases at 1 spaced 0.1 seconds apart.
Require at least a quarter of adjusted maximum airspeed, a forward
arc of ±30 degrees and horizontal range over 4 through 42, or
through 26 for XAA0306. Keep normal flight, spread and acquisition.

## Acceptance

Use [the T113 actor field](../reference/fixtures/T113/method.md),
seed 9821 and sim-40 writer. Hold both commanders. At 5 create
the shooter at (128,24,168) in Air and its opponent in that order.
Use identity orientation and hold both. Enable only the shooter
at the specified beat. In the last three cases issue an explicit
attack then. Let the others acquire automatically.

| Case | Shooter | Target, layer, XYZ | Fire | Inclusive cap | First difference on sim-40 |
| --- | --- | --- | ---: | ---: | ---: |
| a01 | UAA0310 | UEA0305 Air 96,24,168 | 50 | 205 | 52 |
| b01 | UAA0310 | UEA0305 Air 160,24,168 | 50 | 205 | 52 |
| c01 | UAA0310 | UES0302 Water 128,12,169 | 50 | 240 | 52 |
| d01 | UAA0310 | UES0203 Sub 128,8,169 | 50 | 240 | 55 |
| e01 | URA0204 | UES0302 Water 132,12,207 | 9 | 255 | 13 |
| f01 | XSA0204 | UES0302 Water 132,12,207 | 9 | 255 | 13 |
| g01 | XAA0306 | UES0302 Water 132,12,207 | 9 | 255 | 23 |

Compare with the paired ordinary reference readers and the verified
observer. Require both aircraft at 3,600 HP on tick 83, the surface
target at zero on 201 and submarine at zero on 179. The last three
targets have 49,500, 49,000 and 40,992 HP through 253. Require
progress on all 1,402 differing states and 27 scheduled checks.
Compare every live state, view and ordered entry through the cap.
Separate all later data. Preserve the 19 [T82 regression cases](../reference/fixtures/T82/regression-cases.tsv),
the earlier active tests and [T114](../reference/fixtures/T114/method.md).
Reject a lost live match or a changed confirmed absence.

## Submerged target

The carrier changes alone leave 108 unequal states in d01.
The first two projectiles agree through 79. Both start differing
at 80, for 18 beats. The next two pairs repeat at 120 and 160.
A separate difference begins on a victim effect at 182. Keep
these tests separate from the carrier's other three trials.

A specification reviewer verified that UES0203 has only one
target point, its root, and no declared animation. At slot 0
use `UES0203` with parent −1, model XYZ (−0.000248184428,
1.99100006, 0) and the carrier root rotation above. Its scale
is 0.05, so the target rises 0.09955 gameplay units. Keep the
other local frames for the first test. Require both chase paths
to agree from acquisition to impact with no earlier regression.
Check the last 59 beats independently.
