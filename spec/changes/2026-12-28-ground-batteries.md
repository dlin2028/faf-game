# Ground batteries and the naval emplacement

Use the [T113 field](../reference/fixtures/T113/method.md)
with both commanders holding fire. The specification review
of 28 December 2026 identified nine guns with unresolved rack
or exit selectors in sim-68. Use an unmodified shooter in each
case. Compare from beat zero to the listed stop inclusive.

| Trial | Unit | Distance | Stop |
| --- | --- | ---: | ---: |
| prism | UAB2301 | 32 | 220 |
| trio | URB2301 | 32 | 220 |
| opal | UAB2303 | 80 | 420 |
| rain | UEB2303 | 80 | 420 |
| crag | URB2303 | 80 | 420 |
| tower | UEB2302 | 180 | 620 |
| mesa | URB2302 | 180 | 620 |
| crown | UEB2401 | 180 | 620 |
| shoal | XRB2308 | 36 | 420 |

Wait five ticks. Place short range guns at (112,16,64) and
medium range guns at (112,16,32), facing positive Z. Place
the enemy UEB1301 target directly ahead and an allied UEL0105
spotter at X 104 four units behind the target. Supply power
from an allied UEB1301 at (87,16,55).

Long range pieces have a 150 unit minimum and turn slowly.
Place the shooter at (38,16,84), facing positive X with
Y and W set to the square root of one half. Put the target
at (218,16,84) and spotter at (210,16,80). Supply power
at X 17 with four UEB1301 structures at Z 50, 66, 82 and
98. Hold all units for three ticks, release the gun and
order a single attack. Leave fire control to the simulation.

On deep water, use the XRB2308 emplacement at (112,4,168)
and an enemy URS0201 at (112,12,204). Keep the ship from
returning fire. Allow the launch system to change from
XRB2308 to XRB2309 and acquire the ship. Confirm the unit
identity and layer before crediting any launch. The two
IDs use the same model. Preserve the FAF-mounted opening.

Use two recordings and compare ordinary and observed playbacks.
Require identifiable launches from the tested gun, model access,
ordered commands and complete live windows. Include the negative
result if the test fails to exercise the weapon. Never create a
projectile to force evidence for an idle gun.

## Firing paths

The [ground guns](../inventory/ground-batteries.json) use
the same units and field order as the [anti-air controls](2026-12-28-ground-anti-air.md).
The specification review checked all 27 aim selections against
T06 and all rack selectors against the declaration and slot
inventories. Bind the 59 firing controls, the URB2302 exhausts,
the UEB2401 counter gear and the three independent XRB2308
opening supports. Preserve targets, flotation and root name
case, including the lower-case XRB2308 root.

| Model | Aim | Rack | Exits | Recoil on local Z |
| --- | --- | ---: | --- | --- |
| UAB2301 | 3, 9, 14 | 10 | 14 | −.5 |
| URB2301 | 1, 3, 7 | 3 | 7, 9, 8 | −1 |
| UAB2303 | 1, 6, 11 | 7 | 11 | −2 |
| UEB2303 | 1, 2, 6 | 3 | 6 | −2.5 |
| URB2303 | 1, 2, 4 | 3 | 4 | −1 |
| UEB2302 | 1, 2, 5 | 3 | 5 | −15 with −20 at 4 |
| URB2302 | 1, 2, 4 | 3 | 4 | −7 |
| UEB2401 | 1, 2, 10 | 4 | 10 | −40 with −40 at 5 |
| XRB2308 | 1, 5, 10 | 5 | 6, 7, 10, 11, 9, 8 | 0 |

The existing rack controller visits every URB2301 outlet
on each firing pass. For UAB2303 and URB2302, keep the
exit a sibling of the recoil control. Both UEF long range
guns have two sliders on the path. The torpedo rack on
XRB2309 uses the XRB2308 model and aims with the third of
six exits. Preserve the existing opening from the FAF package.

The trial windows cover 3,989 states, 85 checks and 61,467
entries. The nine shooters launched 259 projectiles. Distinguish
projectiles by birth and launcher, since IDs are reused. Three
URB2301 shots, one UEB2302 shot and two URB2302 shots were
still live at their stops. The medium artillery fired one
shell apiece without observed target damage.

Start with static controls. Follow up on the two Aeon
permanent openings and the newly observed UEB2401 opening
separately from the FAF-mounted action. Keep earlier
editions unchanged and verify the full replay windows.

## Aeon opening

Both Aeon guns request permanent opening after construction.
Use [T06 timing](../reference/animation-timing.tsv) with the
listed controls. Whole-action changes use binary32 model rest,
unscaled parent-local XYZ and degrees of signed local X pitch.
The table lists travel from zero, including the full travel
in the indicated direction. Angular motion greater than 90°
still uses a single hinge. Ignore Euler yaw and roll reversals.

| Unit | Slot | Y change | Z change | Pitch | Mean fraction of travel | SD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| UAB2301 | 3 | .137754 | 1.129778 | 0 | .402 | .374 |
| | 7 | 0 | 0 | −120 | .402 | .374 |
| | 9 | 0 | 0 | 115 | .402 | .374 |
| | 12 | 0 | .735296 | 0 | .206 | .336 |
| UAB2303 | 4 | .2 | 1.5 | 10 | .430 | .369 |
| | 5 | 0 | 0 | −130 | .430 | .369 |
| | 6 | −.013397 | −.223205 | 110 | .430 | .369 |
| | 7 | 0 | .6557 | 0 | .430 | .369 |

UAB2303 also holds root Z .1 model unit behind its rest
position throughout the action. Keep all other local components
at rest. Ignore residual local translation below one millionth
of a model unit.

Design each opening as a delayed lift with opposed hinges.
Use a shared cubic smoothstep for the main assembly over the
last four fifths of UAB2301 and six sevenths of UAB2303.
Extend the UAB2301 barrel over the last two fifths. Check
the range, average and standard deviation of displacement.
Require all fractions within .002 of the table. Test actual
firing with standard aiming and recoil. Preserve previous
matching checks and report any remaining projectile differences.

## UEB2401 first acquisition

The [crown recording](../reference/fixtures/T188/access.tsv)
and its independent repeat each read the permanent opening.
This was absent from the no-target survey. Retain the action
at first acquisition, with no restart on the second shot.
The [clock](../reference/fixtures/T188/animation-timing.tsv)
has 111 poses at 30 Hz. Supply a new action only on editions
that include these measurements.

Use the following constant corrections to rest before rounding
to binary32. Translations are local, in model units, and
quaternion components are scalar first. Unlisted components
remain at rest except for translation of the two moving
sections and their exit.

| Slot | XYZ correction | WXYZ correction |
| ---: | --- | --- |
| 0 | 0, 0, 0 | 0, 2.468905080377226e-8, 0, 0 |
| 1 | −6.211126901689568e-8, 0, −.0000133514404296875 | 0, −2.384185791015625e-7, 0, 0 |
| 2 | −1.2803866411559284e-8, .00019550323486328125, .0000019073486328125 | 0, 0, 0, 0 |

The two slides and the exit retain their local rotations.
Whole-action statistics of local Z displacement are as follows.

| Slot | Minimum | Maximum | Mean | Population SD |
| ---: | ---: | ---: | ---: | ---: |
| 4 | .0000458 | 54.0739594 | 36.78005 | 19.974733 |
| 5 | −.0000162 | 44.4457073 | 12.21255 | 16.011293 |
| 10 | −.0000687 | −.000061 | −.0000628 | .0000022 |

Approximate local Y corrections on 4, 5 and 10 by their means
of −.0000219, .000002 and −.0000144. Use the mean Z correction
on 10. Extend the outer section over the first 64% and the
inner over the final 55% with a cubic ease. Keep each mean
and deviation within .15 model units, retain the measured
travel limits and verify positive extension along each axis.
Use no recorded poses. The two launch reports and effect
positions remain separate checks on the complete assembly.

## Independent structures

Keep the generated base proportions. Join the yaw bearing
to the firing hinge with a fork. Use compound sleeves on
recoiling and telescoping artillery. Each sleeve must follow
its own control. Extend the smaller sections into the parent
sleeve far enough to maintain overlap when deployed. Align the
barrels using composed rest positions. For the first Cybran
battery give all three outlets their own barrels. Keep both
vents on the longer Cybran gun with the fixed pitch bearing,
independent of the seven-unit recoil. Position the six torpedo ports
as an upward-facing cluster along the launching barrel's
local Z. Carry each of the
three supports for the naval base on a distinct moving joint.

Give the folding Aeon guns a low base and a guided rising
pedestal. Connect each successive pitch axis with a pair
of side arms. Use an inner tube for extension and a separate
recoil sleeve. On UAB2303 the outlet extends beyond the short
bore. Its retracted firing point is just below ground at
rest. Keep the visible casing short enough to clear the
surface. Extend a fixed rear guide at least .7 model units
behind the pitch pivot to cover the two-unit recoil. Carry a
turntable at the first sliding joint on the smaller gun, with
fixed rails and transverse supports connected to the base. Do not raise the firing point or lower the terrain.

Leave exits, exhausts and aim targets unweighted. Require
the named controls at their assigned indices and reject any
unexpected use of a reserved joint. Compare both model writers,
closed and deployed surface clearance, timing, travel, firing
order and whole replay windows. Reject any visual adjustment
that changes the recorded simulation.

## Torpedo

The shoal replay reads a [one-control torpedo model](../reference/fixtures/T188/models-extra.tsv).
The review of 28 December confirmed the winning resource
in projectiles.scd. The FAF package supplies the blueprint
and script without the model. The launcher selects one of
the six exits. Nothing on the projectile's mesh drives launch,
propulsion, guidance or collision. The engine uses underwater
travel and a centered collision sphere of radius one.

Use the independent torpedo surface. The sole control is
`CANKrilTorpedo01` at 0 with parent −1, position zero and
a negative quarter turn about X. Round the rotation to
binary32 WXYZ (.70710677, −.70710677, 0, 0). Display scale
is .1. Do not copy the surface, material or texture from the
reference. Keep the existing independent and FAF inputs.

With only the new emplacement all 421 state samples agree,
while 213 views differ and checks 300, 350 and 400 fail.
The views differ precisely while torpedoes are live. Compare
again after providing the projectile. Check all 30 births and
removals separately from the transient deployment projectile.
Keep state, views, entries and native checks separate.
