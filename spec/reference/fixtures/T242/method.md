# T242 · Air defense and mobile guns

Use the [T237 procedure](../T237/method.md) with seed 9821.
Spawn at script tick 5 and order after three ticks. All
nine runs place a friendly UEL0105 at (104,16,82).

* XSL0305 starts at (112,16,42). Attack UEB1301 at
  (116,16,82). Run through 206 with the weapon toggle
  off and again with it on before the attack. MainGun
  creates six shots and two respectively.
* URL0104 and XEL0209 start at (112,16,68) and attack
  the same structure through 109. The former applies
  the second controller's idle pitch of 0.0236053466796875
  radians after aiming the first.
* UAL0104, UAL0205, UEL0205, XSL0205 and URL0104 start
  at (112,16,59). Order the opposing airborne UEA0104
  from (120,28,78) to (104,16,78). End at beat 104.

Keep the [other weapon selections](no-launch.tsv) separate
from the 122 launches. The unnamed UAL0205 controller
tracks a target despite its absent Turret. Its second
weapon has two required charge bindings. UEL0205 uses a
different recoil parent for each of the paired shots.

Check [admission](admissions.tsv) and [file reads](access.tsv).
Use the [firing rules](../../../changes/2026-12-28-defenses-and-artillery.md)
and [controllers](controllers.tsv) for the [launches](launch.tsv).
T237 defines clock, axis and binary32 conventions. Compare
measured XYZ and signed forward separately from predicted
muzzle WXYZ. Sim-84 differs on 614 states and 14 scheduled checks.
