# T241 · Fixed defenses

Use the [T237 procedure](../T237/method.md) with the
[T113 field](../T113/inputs.tsv) and seed 9821. Spawn at
script tick 5. Use dry ground at Y 16 and give orders after
three ticks. Coordinates below are X and Z.

| Shooter | Position | Target | Spotter | Friendly power | Cap |
| --- | --- | --- | --- | --- | --- |
| UAB2104, UAB2204, XSB2104 | 112,80 | 120,94 | — | — | 160 |
| URB2101, XSB2101 | 112,64 | 116,84 | 106,82 | 87,55 | 160 |
| UAB2302, XAB2307, XSB2302 | 60,12 | 180,130 | 172,126 | 64–96,70 | 460 |
| XSB2303 | 112,36 | 116,110 | 106,108 | 64–96,53 | 460 |

Start UEA0304 in the air at Y 32 and send it to 104,94.
Ground weapons attack UEB1301 directly. Use UEL0105 as
spotter and UEB1301 for power, stepping by eight along X.

Check all four [return strokes](recoil.tsv) by age from
release. UAB2104 loses selection before shot nine on tick
31. That projectile has a zero target. UAB2204 requires
both charge selectors at 20 and an animated exit at 21.
Retain all 265 births including the 30 whose rotation
differs from the predicted muzzle rotation.

Check [admission](admissions.tsv) and [file reads](access.tsv).
Use the [firing rules](../../../changes/2026-12-28-defenses-and-artillery.md)
and [controllers](controllers.tsv) for the [launches](launch.tsv).
T237 defines clock, axis and binary32 conventions. Compare
measured XYZ and signed forward separately from predicted
muzzle WXYZ. Sim-84 differs on 1,794 states and 32 scheduled checks.
