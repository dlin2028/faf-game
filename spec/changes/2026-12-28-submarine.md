# Deploy XSS0304 weapons on the two naval layers

## Consumers

Use the [level-zero inventory](../inventory/attachment-reference.tsv).
Keep the 15-slot hull and preserve the genuine missing selector
`Torpedo02`. The automatic front torpedo rack requests three
case-sensitive projectile points and needs no fourth point. The
underwater defenses swivel their barrels independently. The
antiaircraft cannon only works on Water and has two outlets. Preserve
the existing exhausts on 9 and 10 and unused 5 as direct children of
0, rebased without changing their rest placement. Reject any other
wiring, an occupied new position or an unexpected size. Lower levels,
drawing and ammunition are unchanged.

Specification review used the pinned [T01 inputs](../reference/fixtures/T01/pins.tsv)
and scfa-re revision. The [T06](../reference/fixtures/T06/access.tsv)
test starts in Sub. The additional Water and surfacing trials below
each read `/units/xss0304/xss0304_aopen.sca` from units.scd. The Sub
control did not. This file is absent from sim-42. A positive read
admits one independent action. No original clip, sampled track or
intermediate pose is an implementation input.

## Parent-local controls

Divide XYZ in world units by decimal .04 and round once to binary32.
Use scalar-first quaternions rounded once. Let e = 2⁻²⁴. Unmarked
orientations are identity. Keep small residuals.

| Slot | Parent | Name | XYZ | Orientation |
| ---: | ---: | --- | --- | --- |
| 0 | −1 | XSS0304 | 0, .16791138, 0 | 1−e, e, 0, 0 |
| 1 | 0 | Right_Turret_Barrel | −.46965916, −.1734189, −.17581415 | .70710677, −5.760117e−8, −.70710677, 5.760117e−8 |
| 2 | 0 | Left_Turret_Barrel | .46674717, −.17341885, −.34151703 | .7071067, 0, .7071068, 0 |
| 3 | 0 | Front_Turret | −.15092939, −.06681017, −.050892196 | |
| 4 | 3 | Front_Turret_Barrel01 | .036405983, .08167156, −.0015910721 | |
| 6 | 0 | Projectile01 | −.11640439, −.28049423, .9843319 | |
| 7 | 0 | Projectile02 | −.29119698, −.15423752, .9752192 | |
| 8 | 0 | Projectile03 | .035535946, −.15423752, .9768937 | |
| 11 | 1 | Right_Turret_Muzzle | .00055877686, .0010960579, .11706448 | |
| 12 | 2 | Left_Turret_Muzzle | .00016807556, .00045188904, .12466106 | 1, 0, 0, −4.776713e−16 |
| 13 | 4 | Front_Turret_Muzzle01 | .014624023, .00123363495, .15769747 | |
| 14 | 4 | Front_Turret_Muzzle02 | −.20092579, .001233654, .15769747 | |

## Independent deployment

Use a non-looping 16-frame, half-second action. The ordinary animator
plays forward, holds at the firing endpoint and reverses when diving.
Sub immediately disables the cannon. A fully deployed mount replaces
Y on 3 with .049475937 and X on 4 with .09492434, both absolute in
the units above. Keep the other local firing controls unchanged at
the endpoints. Hull, torpedo ports and defensive gun controls are
invariant throughout. Aim and firing remain native. Use an authored
smoothstep over the two displacements, with exact binary32 endpoints
and local rotations held. Do not infer intermediate equivalence.

## Acceptance

Reuse the [cruise field](2026-12-27-cruise-rack.md) and bow case
through 250. Keep position, spotter, commander, focus, order, seed,
target and shooter timing unless specified below. Substitute XSS0304.
Make two ordinary passes and check a separate observed pass. Compare
all 251 live states, six reports, views, ordered entries, registry
and positive reads per trial. Count projectile births on reused IDs.

* `shoal` uses Sub at Y 8. `surge` starts in Water at Y 12. Each
  fires from 6, 7, 8, 6 on 10, 21, 32, 43 and repeats every 50 beats,
  totaling 20 births. The first losses of 375 occur on 41 and 36
  respectively. At 248 expect 44,625 and 44,250 HP. Sim-42 first
  differs at 10, with both targets still at 51,000.
* `flak` starts in Sub. Replace the target with UAA0310 in Air at
  118,24,194. At 8 issue one dive toggle. Wait 100 ticks before
  enabling and ordering the attack. Expect the first pair at 110,
  using 13 then 14 with five beats between pairs, 58 births by 250.
  At 248 the target has 37,499.5 HP. Sim-42 first differs at 110 and
  retains 40,000 HP.

The trials exercise neither a moving shooter nor a defense against
an incoming torpedo. Require the independent writer and alternate
assembler to agree on the new clip before accepting it in a build.
