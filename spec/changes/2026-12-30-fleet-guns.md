# T485 · Surface and submerged firing

Exercise mobile firing routes that still lack a weapon observation in
the [T477 roster](../reference/fixtures/T477/operations.tsv). The
[coastal trials](2026-12-30-coastal-defence.md) cover stationary units.
Keep their scripts unchanged. Use the T306 base variants, declarations
and build-independent model resolution. Select the 38 mobile actors
starting on Water or Sub with an untested weapon operation. Require at
least one automatic, non-dummy projectile mount with positive damage,
other than Defense or Anti Air, whose closed radius interval includes
24. Exclude a source if any automatic mount could reach the opposing
commander from either start. Count the ten excluded actors as uncovered
in this screen. Missing layer declarations alone do not exclude a source.

## Scenarios

Use the T305 beach, seed 9821, one eligible source and the stationary
UAB0103 target at (104, 12, 192). Spawn the source on its T306 layer at
tick 5 with z = 192 and y = 12 on Water or 8 on Sub. Verify the actual
layer. Keep the land power supply and the target's Water layer.

* `fleetEast` starts at x = 80 with heading 90 degrees. Spawn the
  target at 8 and order the attack at 10.
* `fleetTurn` starts at x = 128. Read three unsigned bytes a, b, c
  from the start of SHA-256 of UTF-8 `3840/<lowercase ID>`.
  Use heading a mod 121 minus 60 degrees. Spawn the target at
  8 + b mod 12. Order the attack 2 + c mod 17 ticks later.

Pair each ordinary script with the T478 observer. Sample health at
ticks 21, 50, 100, 150 and 198 and compare through beat 200. Keep
the runtime mount count, ordered selector queries, actor poses and
contributing parent points at launch, weapon aim position, candidate
target points, returned projectile, position, orientation and velocity.
Track null returns, surviving beams without a projectile call and
unobserved mounts separately. Verify XES0307 selector order from actual
calls. Slot membership cannot establish the firing sequence.

Compare common events and every live state and check across both
arms and providers. Report reader tails, missing reports and observer
effects separately. Identify the first unequal stage, entity, mount
or slot and component before intervening. A nonfiring mount supplies
no launch evidence. Keep these observed scenarios separate from
movement orders, terrain transitions and wider naval coverage.
