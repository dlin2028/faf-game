# Aim at a UES0302 hull and its gun positions

The surface trials in [the four-ship test](2026-12-27-escorts.md)
still disagree at the first launch after restoring the guns. All
four aim at a UES0302. A specification reviewer verified
[T01](../reference/fixtures/T01/pins.tsv), [T06 final1](../reference/fixtures/T06/access.tsv),
the mounted AI target list, fire controllers and model interfaces.
Target selection can return 0, 3, 4, 8, 6, 13, 10, 5, 12 or 11.
The root and the entity have different centers.

Use [these constraints](../inventory/battleship-constraints.json)
with the [same axes and precision](2026-12-27-escorts.md#evidence-and-units).
Use 54 slots at level zero, scale 0.13. The hull is centered at
`center` with WXYZ (1−e/4,e/4,0,0). From 0 place two supports at
`seat` with the indicated rotations in fore and aft order. Subtract
4e from the rounded Z at aft 2. Keep the independent names on 1
and 2. Put 3–6 under 1 and 8, 10–13 under 2. In `pivots`, each
record gives index, position and rotation key. Preserve the existing
case-sensitive names. Leave the two decorative spinners independent.
No separate opening action drives these target points.

First correct the target pivots in isolation. Check f01, l01, g01
and d01 against their unchanged reference streams. Require the
forward gun's first launch to agree at beat 15 on f01, no loss in
any other surface trial and no new difference on T114. Keep a
separate comparison for the ship firing back.

## Why changing the target matters

In pinned scfa-re, `UnitWeapon.cpp` uses `PickTargetPointAboveWater`
for the four ordinary surface guns and the cruise weapon. In
`UnitBuildQueries.inl` this selects among eligible points in list
order, filtering on world height strictly greater than water level.
Torpedoes can choose from all ten. Correcting these points restored
all 664 live states in the four incoming-fire tests with no other
change to those shots.

## Returning fire

A second review verified the three batteries, four anti-air guns
and two defense stations against mounted UES0302 and the common
controller. Use [declared names and slots](../inventory/attachment-reference.tsv).
For all three main batteries use index i from zero to two in suffix
order. For both rack and outlet read `cannon` positions as X and Y
multiplied by e and f(Z) + delta·e. Pair by i. The central rack
takes pitch and the corresponding muzzle supplies the aim. Slave
the other two elevations. A volley launches all three in order on
the same tick for 1,000 damage each. The nominal interval is 200
ticks. Recoil is −0.25 Z at the rack with −6 Z telescoping at the
muzzle. The longer stroke sets return speed for both to 7.5/20
after one tick.

* Yaw 3 uses racks 14–16, tips 29–31. Rack orientation is
  (1,5e,0,0) first, (1,5e,−9.31125294×10⁻¹⁴,−8.74227908×10⁻⁸)
  for the next two. Both side outlets use (1,−2e,0,0). Use
  (1,−4.76837556×10⁻⁷,4.76837499×10⁻⁷,7.1525551×10⁻⁷) for 30.
* Yaw 4 uses 17–19 and 32–34 with identity rotations.
* Yaw 8 uses 22–24 and 35–37. Use (1,−1.80951879×10⁻¹³,e,
  −7.5896719×10⁻⁷) at each rack, (1,−4.37112355×10⁻⁸,
  1.04215707×10⁻¹⁴,e) at each outlet.

Use `antiair` in order with pairs under 5 → 20 → 44,45 then
11 → 26 → 50,51 then 6 → 21 → 46,47 then 10 → 25 → 48,49.
Use axis at the rack and first and second for its outlets.
Both port racks use (0.999950171,0.00998170488,−4.75964779×10⁻⁹,
4.76813398×10⁻⁷). Their first outlets use (0.999961913,0.008726486,
2.38409513×10⁻⁷,2.08055639×10⁻⁹). At 50 use (1,3e,12e²,−4e).
Aim at the first of each pair. Preserve all four same-label instances.
Each fires two shots with no delay every 17 nominal ticks.
Recoil is −0.25 Z, return 0.3125/1.7.

For tactical defense use `intercept` at 12 → 27 → 52 right and
13 → 28 → 53 left. Left axis is (1,0,7e,0), tip (1,−15e,90e²,6e).
The racks spin about local Z when active. Hold fire blocks automatic
acquisition. Keep the independent drawing. Retain wake and spinner
identities. Attach 7, 38, 39 to 1 and 9, 40 to 2. Preserve their
independent rest positions. These are outside the targeting chains.

For t01 repeat f01 with UES0302 shooting at the same class at
(160,12,186), scout (160,12,191), through beat 302. Require volleys
at 34, 36, 60 and 200 ticks later. The reference loses 18,000 HP
in six decreases. Sim-39 loses none. For h01 repeat r01 with UES0302
as shooter. Require 5,724 HP remaining through 138, compared to 5,664
on sim-39. Check every live beat through 140 and every scheduled check
including zero. Neither trial qualifies the tactical defense.
