# Align the URA0104 carrier and its passenger controls

Use the same engine and [passenger recipe](2026-12-27-cargo.md)
as XEA0306. [T113](../reference/fixtures/T113/method.md) uses the
same passengers in trials 08 and 10. The new passenger frames alone
leave 408 unequal states per run. The first difference at beat 13
precedes pickup. A separate reference reader reproduced both load
orders and both attack and hold pairs twice in clean playback and
once with observation. The target of the ground attack survives
with 1,488 HP. Sim-38 misses the third hit, leaving 1,492 HP.

A specification reviewer on 27 December 2026 checked the
[T01 inputs](../reference/fixtures/T01/pins.tsv), [T06 selection](../reference/fixtures/T06/access.tsv),
the selected carrier, action and weapon declarations and the active
chains. Use the same [local convention](2026-12-27-firing-points.md)
and u = 2⁻²⁰ model units for all XYZ unless stated otherwise.
Apply model scale 0.06 once. Keep the independent drawing. This
recipe covers physical interfaces of the 59-slot level-zero model.
It does not require the original model or motion samples.

## Central supports and weapons

Place the hull at (0, 20918036, 0), WXYZ (1−u/16, √2·u/16, 0, 0).
Place Char04, Char02, Char03 at slots 3, 4, 5 under 0 with X
287.04541015625. In order use YZ (2244256.25, −41413296),
(3053125, 21048868), (2822059.5, −9090068). For each use (1, u/2, 0, 0).
Char01 at slot 6 under 0 is (40088.546875, −3122296.25, 42670800),
rotation (1, u/4, 0, 0).

* Air uses 5 → 17 → 25 → 57 with (0, 3109973.5, 829709),
  (−0.100830078125, 2698232.25, 3457781.75) and
  (−286.945953369141, 71.8932952880859, 4666260).
* Ground uses 6 → 24 → 32 → 58 at (−40088.546875, −10902897, 6940746),
  (0, 20.3249549865723, 5669978.5), (0.0009765625, 6.37389993667603, 10970391).
  At 24 use (1, −u/16, 0, 0). At 58 use (0.999993384, 0.00363325281, 0, 0).

All omitted rotations are identity. Keep the two existing turret names
and tip names. Each turret supplies both axes. Use its tip for aim and
fire. Preserve native recoil and the independent visible wing panels.

Keep the three observed front leg effect leaves separate from
transport and weapons. Under 6 assign 18 → 26, 21 → 29 and
23 → 31. Use `Front_Right_Leg03_B02`, `Front_Left_Leg03_B02` and
`Front_Left_Leg01_B02` at the leaves. The third name and Char04 at
3 complete [T113](../reference/fixtures/T113/findings.md) warning
lookups. Keep independent positions and no active descendant on
these effect leaves. Verify the new parent of 26 separately from
the sim-34 through sim-38 checks.

## Five pairs of pickup points

For pairs zero through four use row number j = 4, 0, 1, 2, 3 in order.
Place right then left supports in slots 7–16 under 3, 4, 5, 5, 5.
Use X = ±(6952752 − 523784j), positive on the right.
Use Y = −4409011, −5217922.5, −4986846.5, −4986851, −4986830.5
and Z = 12170807, −9008289, 10864053, 391678.3125, −9678764.

Attach the small pickup point to each support 40 slots later. Use
`Right_Attachpoint` and `Left_Attachpoint` followed by j+1 with two
decimal digits. For the five right points use

* X = 5942430, 5944446, 5943944, 5943440, 5942934
* Y = −3004147, −3004131.5, −3004141.75, −3004132.75, −3004157.75
* Z = −48884.328125, 15754.6708984375, −38510.078125, 12570.6708984375, −12650.3291015625.

Negate X and subtract 574, 574, 572, 572, 574 on the left.
At 48 only, add −6.75 to Y and 104860 to Z. Use
(0.707106709, 0, 0.707106829, −0) on the right and
(0.707106829, √2·u/4, −0.707106709, −√2·u/4) on the left.

Slots 41–46 belong to 6. Use `Attachpoint_` plus Med_01, Lrg_01,
Med_04, Med_02, Med_05, Lrg_02 in order. X = 10454798, 17648.19921875,
−10482698, 10454662, −10609444, 80667.953125. Add 0, 0, 4, 4.75, 0.75,
0.75 to Y = −1687457. Add 0, 680, 52, 144, 0, 0 to Z = −36009304
for the first three and −56641324 for the last three. Remove all old
synthetic hook names. Reject duplicates and occupied control slots.
The small, medium and large classes have ten, four and two candidates.

## Action participation

Keep the opening active for 61 frames over two seconds. Hold the
root at its rest Y minus 230188u, retaining its other components.
Include 3–17, 25 and 41–57 in this action with their rest rotations.
Do not animate 24, 32 or 58 directly. In model units, slide 5 from
21.78463554 above rest in Z to rest over the first second at constant
speed. Slide 3 from 40.49657726 above rest in Z to rest over two
seconds. An independent kinematic fit uses time t in seconds,
D = 40.49657726, v = D/2 and deceleration a = 12.59055. Through
the first second the remaining distance is D − vt − at(1−t/2).
For h = t−1 in the second second use
(1−h)²((D−a)(1+2h)/2 − vh). This joins at speed v and ends
stationary. The reviewer measured an error below 0.0000032 model
units on 3 and 0.0000013 on 5 before rounding. This does not
guarantee bit equality. Use these settled adjustments to local Z in u on the
remaining channels. Hold unspecified translations at rest.

| Slot | Adjustment |
| --- | ---: |
| 7, 8 | −4 |
| 13, 14, 17 | −0.8125 |
| 15, 16 | −1 |
| 25 | 0.25 |
| 47, 48 | 0.1796875 |
| 49, 50, 53–56 | 0.1806640625 |
| 51, 52 | 0.0546875 |

Takeoff and landing have 141 and 146 frames over binary32 values of
14/3 and 29/6 seconds. Layer both over the opening using the same
held root and slot 6 at its rest Y plus 10u with identity rotation.
Leave motion selection and rates to the existing runtime. Preserve
the independent moving panels in each action.

The initial Z-only approximation restored both cargo recordings and
the ground attack. The air attack differs only on one projectile at
beats 14–17. A reviewer also measured slight vertical travel on 3
and 5. Try the common straight axis with Y = rest Y − 0.8u times
the remaining Z distance in model units. Keep that correction only
if it restores agreement without a new difference. Preserve all
other channels.

## Acceptance

* Cargo trials 08 and 10 first assign S to 47 at tick 43, then
  F to 43 and N to 41 at tick 62, releasing S, F, N at 252.
  Check the approach, carriage and post-release states through 420.
* Keep both hold arms identical through beat 220. Check air trial 28
  for 12 hits and 356 HP, including a tenth hit at 43. Check ground
  trial 32 for three hits at 32, 42 and 53. Match every computed
  check and ordered live state, view and entry before declaring a
  trial equal. Exclude the reader tail.
* Require no loss of previous matches on T114. Keep the original
  startup and release order. Reject any dependency on the test
  map, order, seed or output.
