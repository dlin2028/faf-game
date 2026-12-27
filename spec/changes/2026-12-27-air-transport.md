# Keep water effects and pickup choices on physical controls

A weapon can finish its last shot before the first difference. In the
[escort tests](2026-12-27-escorts.md#exercise-the-same-commands) the
aircraft that falls into the water selects numeric positions during
destruction. A position at or below the surface uses an additional
random lifetime. Changing this decision changes subsequent effects,
the random stream and the sinking anchor.

On 27 December 2026 separate specification reviewers verified the
[T01 inputs](../reference/fixtures/T01/pins.tsv), [T06 models and actions](../reference/fixtures/T06/access.tsv),
FAF transport and air weapon declarations and [the sinking sequence](2026-12-27-sinking.md).
One reviewer observed numeric calls with [T85](../reference/fixtures/T85/README.md)
and the [private water observer](2026-12-27-scout.md). Both matched
clean state, view, ordered entries, checks and registration. The engine
applies scale once. Use local XYZ and WXYZ, f for binary32 rounding,
u = 2⁻²⁰ and e = u/16. Preserve local residuals.

## UEA0305

Use 23 controls, scale 0.1. Root XYZ (0,0,5.69052267), rotation
(1−e,√2·e,0,0), no root action. Assign exact [declared names](../inventory/attachment-reference.tsv)
in physical order. No rack or other parent may acquire a second name.

* For i = 0,1, use suffix 01,02 for each lower chain
  0 → 3+i → 9+i → 21+i. Pivot ((2i−1)0.87, 0.932954311, −6.13420486)
  and barrel ((−5477+5677i)e, 0.0297799092−8ie, 1.77779198−2ie)
  use identity rotation. Use tip ((−134009+265231i)e,
  −0.0725866556−2.5ie, 0.719656765+4ie). Tip rotations are
  (1,−4.37114132×10⁻⁸,4e,−1.0421613×10⁻¹⁴) and
  (1,−4.37113634×10⁻⁸,4e−2⁻⁴⁶,−2.82129974×10⁻⁷).
  The primary axes use 3. The other pitch uses 10. Alternate racks
  9 and 10, with no recoil. Preserve the independent jet controls.
* For the upper gun place 2 under 0 at (0.00183501618,4.58707952,
  −1.625−4e) with (1,−1.26822631×10⁻²²,0,0).
  Pitch and aim both use 8 under 2 with (2.85198247×10⁻⁸,
  0.240052879,−2.11000653×10⁻⁷) and identity rotation.
  Under 8 for i = 0,1 (suffix 02,01) use slot 19+i at
  ((1535878.75−3126946.5i)e,(−474763.625+0.375i)e,2.1714046).
  Use (1,a,4e,a) with a = −4.37113847×10⁻⁸. Fire 20 then 19
  together every 13 nominal ticks with −0.25 recoil. The held victim
  cases exercise death and alignment only.

## UEA0107

Use the [sim-39 hull](2026-12-27-sinking.md) and scale 0.059.
Replace the six synthetic selectors occupying the undercarriage.
Preserve both confirmed missing weapon names. Use actual pickup
points and keep the drawn clamps independent of passenger transforms.

All XYZ in the following table are in u. Let A = 4579131.5.
Use Head and Tail at 1 and 2 under 0, with XYZ (253,9107528,20305958)
and (253,9439283,−27391890). Use identity rotation except for
Tail X = −e(1−e). Under Head place slots 23–25 in order with
X = (24−slot)A, YZ = (−899277.3125,−15375554) and
(1,0,−4e,0). Name them `Attachpoint_Med_01`, `Attachpoint_Lrg_02`,
`Attachpoint_Med_03`.

| Row | Left, right | Parent | Y | Z |
| --- | --- | --- | ---: | ---: |
| 1 | 22, 21 | 1 | −899277.5625 | −10163113 |
| 2 | 19, 20 | 0 | 8208254 | −199431.203125 |
| 3 | 26, 27 | 2 | −1231028 | 16804960 |

Left X = A, right X = −A+2−row. Add 253 on row 2 to both.
Use `Left_Attachpoint_sml_0` or `Right_Attachpoint_sml_0` plus
row. Let h = f(√½), k = f(2√2·e). Left rotation (h−e,k,h+e,k),
right (h+we,mk,−h+ye,−mk) with triples (w,m,y) of (2,1,2),
(3,2,2) and (3,2,3). Hold 0, 1, 2 and all nine candidates at rest
explicitly in the 56-frame action. The existing controller can slide
Head −15 and Tail +15 on creation, returning at 10 model units per
second on completion. An immediate completion may replace the goals
before the first update. Leave all selection, reservation and retreat
to the existing controller.

## Undercarriage

Use independent equipment in the following functional envelopes
in world units. Mirrored forward pivots 5 and 6 follow Head,
rear 8 and 9 follow Tail, with 5 on negative X and 8 on positive X.
Place the forward pivots 1.5 to 1.75 ahead and the rear pivots 1.75 to
2 aft of the open hull. Both pairs stand 0.25 to 0.30 high. Place a
foot at 13,14,16,17 in corresponding order. Allow the feet to approach
ground level and fold to a height between 0.30 and 0.40. Keep the
retracted rear foot 1.5 to 1.75 aft. The engine stations 3,4 and
7,10 move with the respective slides. Carry their exhausts
28–31 through brackets 11,12,15,18 in order. Keep these above the
water in the applicable test orientations. A negative water check
does not imply a negative local Y. Use a single geometry and landing
motion, with no reference to the victim's fate.

## Acceptance

* At the nonroot numeric queries in w01, 5 is above, 16 at or below,
  29 then 29 above. In b01 all of 31, 23, 15, 19 are above. In r01
  22, 18 and 3 are above. Its later 20 is outside live time.
  The last slot-zero check is at or below on these three trials.
  In T113 trial 40 the four nonroot checks 28, 3, 18 and 25 as well
  as the second slot-zero check stay above. Verify via clean and
  observed playbacks. Require all live streams including deaths,
  with no change to the already matching s01.
* For j01 and k01 use [the T113 pickup routine](../reference/fixtures/T113/method.md)
  from the two URA0104 tests with shooter replaced by UEA0107.
  Keep seed 9821, passengers and initial coordinates. Spawn at 5,
  issue the two load orders separately at 9 and unload at 200 toward
  (160,16,96). The two reference recordings agree through 420.
  Require S on 26 at 41 and then F on 25 followed by N on 23 at 62.
  The older build only took S and N. Recover all 412 unequal states
  per run including approach and release and all eight unequal checks.
  Keep the separate T114 comparisons and prior firing tests.

## Place the exhausts on the generated outlets

The first gunship build put every exhaust on the same point. On
r01 it corrected the first water decision but slot 18 remained
0.0036 world units below the surface at 122. The reference uses
the above-water branch there. A reviewer verified the rear engine
supports 6, 7 and 11–14. The forward one supports 15–18.

Use the [independent drawn engine layout](../../generators/model/fleet.mjs).
The dimensions are 10, 5 and 12 model units. Put the two stations
at Y = 0.024 height and Z = −0.261 or 0.217 length in the drawing.
Subtract the root Z when converting to local coordinates. Under the
rear station put 6 and 7 at X = ±0.181 width. At each station use
two outlets per side, separated by 0.04 width and centered on the
same axes. Set Z relative to the station at −0.206 length.
Use exhaust numbers 05–08 in order on the back, then 02,01,04,03
on the front. Preserve the independent engine drawing and ordinary
jet controllers. Repeat r01, s01 and h01 as well as the T114 comparison.
