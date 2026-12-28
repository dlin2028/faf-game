# T244 · Torpedoes and countermeasures

Follow the [T237 procedure](../T237/method.md) with seed
9821. Spawn at script tick 5 and order after three ticks.

* Place XES0102 or UAS0305 at (112,12,172) against submerged
  UES0203 at (131,8,172) through 170. The submarine attacks
  in both. XES0102 also attacks the submarine.
* Send UAA0204 and UEA0204 individually from (112,24,138)
  in the air against XSS0202 at (116,12,172) through 164.
* Place XES0205 at (112,12,172) opposite XSS0202 at
  (131,12,172) through 75. Retain all 58 active selections
  in the [tracker count](no-launch.tsv).
* Put XSS0304 underwater at (112,8,172) opposite XES0102
  at (138,12,172) on the surface. Both attack through 164.

XSS0304 uses slots 6, 12 and 11 in that order at tick 60.
XES0102 requests slot 2 at 110, 114 and 118 after losing
its target. All three returned handles were already
destroyed. Exclude them from the 59 live launches.

Check [admission](admissions.tsv) and [file reads](access.tsv).
Use the [firing rules](../../../changes/2026-12-28-defenses-and-artillery.md)
and [controllers](controllers.tsv) for the [launches](launch.tsv).
T237 defines clock, axis and binary32 conventions. Compare
measured XYZ and signed forward separately from predicted
muzzle WXYZ. Sim-84 differs on 263 states and 6 scheduled checks.
