# Extend the deployed defense rule to three factions

Use the [sim-44 interception controls](2026-12-28-strategic-defense.md)
unchanged except for the defender. A specification reviewer checked
the [T01 inputs](../reference/fixtures/T01/pins.tsv), selected T06
models, timing and [weapon slots](../inventory/attachment-reference.tsv).
Keep the effect selectors, package code, geometry, all lower levels of
detail, and existing door animations. Only the three listed LOD0 models
change for this correction.

## Mounted points after opening

Let F be one binary32 rounding. For each XYZ component p use
F(F(p)/F(scale)). Use F on each WXYZ component. Use the project's
identity root at the origin. A blank orientation means identity.
The two upright outlets use (0.7071066499, −0.7071066499, 0, 0).

| Unit | Scale | Slot and selector | Parent | Parent-local XYZ | WXYZ |
| --- | ---: | --- | ---: | --- | --- |
| UAB4302 | 0.1 | 1 Turret | 0 | 1.430511531e−7, 1.031273127, 1.738596183e−7 | upright |
| URB4302 | 0.1 | 5 Missile_Attachpoint | 0 | 0, 0.5013344884, 8.451865341e−8 | upright |
| XSB4302 | 0.05 | 7 B01 | 0 | −0.1252530366, 0.5595015883, 0.168815285 | |
| XSB4302 | 0.05 | 8 Missile_Attachpoint | 7 | −0.004916906357, 0.5287821889, 0.003692254424 | 0.6532814503, −0.6532813311, −0.2705980241, −0.2705979347 |

XSB4302 needs two separate additions in that order. A single point
loses one step of X precision at the test site. Do not add Floatation.
URB4302 uses its root for the rack and 5 for the outlet. Keep
Floatation at 4. Both other defenses use the same point for rack
and outlet. UAB4302 retains Floatation at 9. Its two non-firing
dependents on the reference do not justify adding new controls.

UAB4302 currently drives the painted door from bracket Lug1 on 1.
Move that bracket, its rest point, and every door weight together
to the unconsumed 2. Keep its name. Leave the other brackets, clip
and lower detail as they are. Reject an occupied destination, another
selector on either slot, or a child that would follow the wrong point.

The three opening durations are 3, 5/3 and 1.1 seconds. UAB4302 reaches
the held pose at 30 advances and signals completion at 31. URB4302
holds its point throughout. XSB4302 moves both support and outlet.
Use the deployed rule for fully operational sites. Require the existing
animated door to remain active. Earlier launch points on UAB4302 and
XSB4302 remain unverified.

## Activation and control

Use the same submarine, placement, timing, seed and cap as in sim-44.
Create one defense at a time, first with one tactical round and then
with none. All three acquire the strategic projectile at 182 when armed.
The following readings at the site apply at ticks 182 and 183.

| Trial | Site | XYZ |
| --- | --- | --- |
| iris | UAB4302 | 112, 17.0312729, 64 |
| needle | URB4302 | 112, 16.5013351, 64 |
| bow | XSB4302 | 111.869835, 17.0882835, 64.1725082 |

Require a new defensive projectile at beat 182, spent ammunition
at tick 183 and no target at 197. All three sites finish on 3,800 HP.
Require no defensive shot and disappearance by ticks 266, 263 and 265
respectively without ammunition. All sim-44 armed readings diverge
at 182, check 200. The empty controls already agree. Compare the
complete live state, view, check and ordered entry streams through 650.
