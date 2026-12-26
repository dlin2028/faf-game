# X1 · Direction of construction

[The three mirrored pairs](findings.md) change by exactly one tick in opposite directions. Test an arm exchange with the same dimensions as the generated sim-11 XSL0001. The independent UAL0001 design and the engine's direction calculation motivate this test. It leaves all native rates, waits and controller decisions intact.

## Geometry

Positive Z is forward. Keep torso 3 at (0, 0.53, 0). Move the complete tool to positive X and the gun to negative X. Use the following absolute rest centers in unit-envelope fractions. Maintain the parent chain from the torso through the respective shoulder and hinge to the opening. Use the same identity rotations and binary32 arithmetic as in the existing rigid-arm generator. At each detail level draw the appropriate casing, fasteners, aperture or pair of jaws with its arm. Keep the registered names and indices unchanged.

| Use | Shoulder | Hinge | Tip | X | Tip Z |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tool | 7 | 11 | 20 | +0.383 | 0.40 |
| Gun | 8 | 12 | 21 | −0.383 | 0.475 |

At each X, the shoulder is at Y 0.766 and Z −0.02. The hinge is at Y 0.598 and Z 0.04. The tip is level with its hinge. Put the two corresponding removable covers 15 and 16 on their respective shoulders at 0.354 times the sign of X, Y 0.76 and Z −0.147. Keep the back cover and leg assembly unchanged. Reuse the unchanged walk. No new controller names or unobserved poses are needed.

## Decision

Freeze the proposal and verify that the only changed generated file is this actor’s level-zero model (its only requested level). Require the ordinary and instrumented trials in [T37](README.md) on all calibration scenes. Retain the untouched movement test with both inputs active. Require recovery of all six changed starts and preserve all eleven exact scenes before testing on withheld scenes. Require no regression on those scenes. Count changed state, check and packet results, even when the first birth is unchanged. If the proposal survives, test it in the [six opposite seat roles](../T36/other.md) and run the complete T25 suite on the integrated package, reporting all failures. A stationary timing recovery is insufficient to claim agreement in combat.
