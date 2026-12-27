# Preserve launch positions when a gate turns

The [P4](../reference/fixtures/T77/alternative.md) supports give the
correct projectile offsets for URB0304 at three headings. At 27°
the right outlet of the first gate is one binary32 step too far
along world X. All three of its launches differ until removal.
This supplement supersedes the URB0304 parent restriction in the
[older rule](2026-12-26-launch-controls.md). Keep every other
actor unchanged.

## Cause and evidence

A specification reviewer verified the [T01 mounts](../reference/fixtures/T01/pins.tsv),
[T06 provider](../reference/fixtures/T06/access.tsv), active gate
effects and local dependencies on 27 December 2026. The consumer
reads the world position of each outlet at launch. It does not
aim a turret. Scfa-re composes and rounds the successive parent
translations. Collapsing the gate and pivot into one translation
can change the final rounding. The right front discrepancy at
27° is +1/65,536 in world X. A position at the right place in
the upright frame is insufficient.

Use the independent construction below. Repeated physical offsets
share one parameter. The reviewer checked this rule with the
[T82 projection](../reference/fixtures/T82/frame.mjs) against all
24 [T77 launch locations](../reference/fixtures/T77/launch-gates.tsv)
and 72 [trajectory samples](../reference/fixtures/T77/shots.tsv).
Those are geometric checks. Require ordinary playback separately.

## Three pairs of outlets

Keep the 31 existing labels and the drawing. Use the [attachment
convention](2026-12-27-attachment-frames.md). XYZ are model units
unless marked otherwise. Apply scale 0.07 once. WXYZ are local
rotations. Round the components to binary32 on storage and use
unit rotations for inverse binds. Let f be binary32 rounding,
h = −sin(f(π)), r = f(h), d = 2⁻²⁴ and c = √0.5.

1. At 0 use (0,0.65,0) and (c,−c,0,0).
2. Make 2, 3 and 4 direct children of 0. Use (0.486488,Y,12.61859)
   and (1,−r,−2r²,2r³). Use the table below for Y.
3. Each gate has two pivots. Their common XYZ is (X,0.04641,10.67496)
   with X = 18.114195 right and −18.10526 left. At 10 use
   (18.299021,0.04641,14.68138) instead. Use (1,−r,0,0) except at
   7, which has identity rotation.
4. Each pivot carries one existing outlet on its own side. Use
   (X,V,0.151355) with X = −3.419666 right and 3.366746 left.
   For 27 replace X by −3.604491 and Z by −3.855059. For the
   left side subtract 0.000535 from V. Use
   (0.5+kd, 0.5, s(0.5−kd), s × 0.5). On the right s = −1
   and k = 3. On the left s = 1 and k is −1 at 26 and 2 elsewhere.

| Gate | Y | Pivots right, left | Outlets right, left | V |
| ---: | ---: | --- | --- | ---: |
| 2 | −20.57956 | 6, 7 | 25, 26 | −0.016737 |
| 3 | −0.26706 | 10, 11 | 27, 28 | 0.069421 |
| 4 | 20.29631 | 14, 15 | 29, 30 | 0.060701 |

Keep the neutral placement of uninvolved direct children. For
their existing local identity rotation use (c,c,0,0) and map
(X,Y,Z) to (X,−Z,Y−f(0.65)). Keep 18 and 19–24 separate from
the firing path. An incoming attack or construction order would
need its own test before changing their gameplay points. No active
gate clip requires a change.

## Required comparison

Repeat the [four T77 placements](../reference/fixtures/T77/launch-fields.tsv)
on the same final3 commands and field variants. Preserve the fixed
control. Keep the actual 18 projectile IDs, including the gap at
15. Expect pairs left then right after completion. In gate order,
the first set appears after 1, 5 and 11 ticks, the second after 6,
12 and 18, and the third after 23, 27 and 31. Use ordinary engine
timing, orientation and vertical movement.

On sim-41 all four installed passes had 17,102 ordered entries
through beat 60. Only the oblique placement had differing projectiles.
Require 138 recovered entries, on IDs 10000002, 10000006 and 1000000e
in hexadecimal, with no new difference on any placement. Separate
later packets. Preserve the 95 other differences on the two moving
beam controls and check the [four ordinary recordings](../reference/fixtures/T114/method.md).
Neither the obsolete P4 failure nor an isolated placement can be
used to infer a complete match result.
