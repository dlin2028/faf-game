# T561 · Faction interceptors and silo interruption

Use [T559](2026-12-31-strategic-production.md) as the control.
Preserve its generated scripts byte for byte. Add a separate
strategicExtended group. Give each input both an ordinary arm and
an observation arm on Actor Lab with the same tools, map, armies,
settings, orders and seed as T559.

## Paired strategic and defensive rounds

Replace both UEF actors in the T559 interception case with one of
the pairs below. Keep the whole funding schedule, placement,
command and sampling order unchanged. In particular feed each
army 500 mass every 100 ticks from 100 through 3,000, request
pause at 40, release pause at 65, release fire and issue the
ground order at 3,100. Keep the inclusive cap of 3,450. Each
defense uses the tactical lane, rate 1,080 and capacity 7.
Each attacker uses the strategic lane, rate 1,500 and capacity 5.

| Case | Defense and path | Attacker and path |
| --- | --- | --- |
| aeon | UAB4302, 0 → 1 Turret | UAB2305, 0 → 4 B04 → 12 Turret_Muzzle01 |
| cybran | URB4302, 0 → 5 Missile_Attachpoint | URB2305, 0 → 7 Projectile |
| seraphim | XSB4302, 0 → 7 → 8 Missile_Attachpoint | XSB2305, 0 → 10 Projectile01 |

Use weapon 1. Each defense has label MissileRack. The attackers
in table order have labels QuantumMissiles, NukeMissiles and
InainoMissiles. Sample the listed attachment paths at each
script poll, including the held intervals and unpack, and again
at the actual launch query. Capture B04 on the aeon strategic
unit if an emitter or visibility request selects it. Compare the
actual target, missile identities, transforms, velocity, contact
and loss in order. Retain unexpected or missing model requests.
Do not assume a launch delay, a successful intercept or a
changed state on the strength of a declaration. Use [T243](../reference/fixtures/T243/method.md)
for the previous granted-ammunition checks.

Capture active clocks at each path query in the three interception
probes. Use the weapon UnpackAnimator then the unit
PermOpenAnimManipulator, elapsed seconds, duration, fraction and
reported rate, in order. Mark an absent controller explicitly.
Observe both clocks even if one has stopped. A zero rate alone
does not identify a phase.

## Interrupted experimental job

Repeat the T559 experimental input, including the initial bank,
single attacker, opposing target, tick 690 strike and cap 1,050.
At 40 request StopSiloBuild on the existing unit. At 65 request a
single new strategic job for the same owner. Use these two requests
in place of pause and resume. Preserve measurements before the
orders. Keep the negative pause control in T559. Measure work
reset or retention, cost, idle interval, callback and slider
sequence, ammunition and launch. No artificial stock or top-up.

Use the screened paired observations to pin activity conditions.
Check the complete set of owner IDs, ordered commands and balances,
production intervals and native caps before crediting an operation.
Distinguish a wrong observed coordinate from a missing observation.
Reject dropped launch and poll rows, swapped parents or projectiles,
unqualified probes and a changed reference. Check each pair with
an ordinary native recording and keep later shutdown rows separate.
