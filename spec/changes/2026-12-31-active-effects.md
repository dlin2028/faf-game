# T611 · Exhaust and damage during activation

Use the [T610](2026-12-31-land-effects.md) field, seed, actors'
maximum HP and paired method. Keep both commanders on hold.
At tick 5, create URL0401 at (42,16,44), an enemy UEB1301 at
(212,16,82), a friendly UEL0105 at (200,16,82) and URL0309 at
(112,16,65) in order. Hold fire and set the engineer's lab build
rate to 10,000. At 8 enable fire and order the artillery to attack
UEB1301. At 10 issue a mobile URL0402 build at (112,16,80).
From that tick grant the first army 100,000 mass and 1,000,000
energy per tick. Find the real construction product, put it on
hold fire and observe its first completed tick.

Use T610's four damage amounts on URL0401 at 18, 20, 76 and 102.
Apply its URL0402 amounts one, nine, 27 and 45 ticks after the
observed completion. Check actual lives, health, target and build
fraction first. Mark the end at 179. Never prescribe emitter calls,
slot selection, draws or projectile creation.

Compare the [T245](../reference/fixtures/T245/method.md) firing path
and opening group 262 with the real new-build activation group 265.
Measure the root, yaw, pitch, readiness and muzzle ancestors of
URL0401 and the six exhaust controls on URL0402. Use the ordered
slot sets from T610 plus 2, 4, 5, 6, 7, 8, 11 and 28 on URL0401.
Sample the opening during fractional travel and the transition to
enabled aim. Record the activation hold, rate changes, first
exhaust call and subsequent travel and recovery. Convert body
XYZW to WXYZ once. Keep sampled sockets and actual consumer calls
separate. Loading an action alone cannot establish its contribution.

Require all non-observer markers and live streams to agree between
arms for each provider. Compare every call, numeric and named point,
heading, pitch, effect and random draw. Keep tails separate. Reject
a changed order or parent, a reversed heading, or loss of a hold
even if ordinary native checks agree. An inferred world rotation
remains distinct from an observed forward vector.

## Measured correction

The first unequal poll on sim-119 is URL0401 slot 1, tick 5, row 48.
The first unequal effect chain occurs at 76. The two T610 rest changes
by themselves leave 1,948 incorrect rows. Use the [T611 controls](../reference/fixtures/T611/controls.tsv)
and the following additions. Preserve every previous slot name, including
generated names where no reference selector is needed.

* Retain the T610 parents. Put URL0401 slot 3 under 1. Put 16 under 10,
  22 under 16 and 33 under 22. Apply exact rest XYZ and WXYZ to those
  four slots. Recompose the absolute bind frames. Reject a partial chain.
* In group 262 keep the existing six bindings. Append moving samples for
  1, 3, 6, 7, 10, 11, 12, 13, 16, 17, 18, 19, 22, 23, 30, 33 and 34
  in slot order. Group 265 needs 30, 32 and 34. Use the [screened
  samples](../reference/fixtures/T611/channels.tsv) for the controller
  that actually consumes each slot. Repeat a single word through all
  frames of a constant component. Decode words as signed binary32 XYZ
  followed by WXYZ. Check the interleaved bytes in little-endian order.
  The rest-only 262/24 already matches and needs no new binding.
* The mask flag at 10 precedes its first visible effect on aim. Preserve
  the preceding aim through 10, suppress it from 11 through 77 and restore
  it at 78. Group 265 already shows zero time at 63 with the resting pose.
  Its zero-time pose applies from 64 through 92 including the first ten
  exhaust calls. The later transition must not acquire a one-tick offset.

Check both models with no new action bindings, then the two actions and
models together. Require all T610 outcomes, 3,828 polled points, 38
selected numeric points, 74 contributing parents and all named calls
in T611. A polling difference counts independently of each call. Keep
post-cap samples separate from the simulation evidence.
