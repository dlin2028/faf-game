# T392 · Air defense after a normal upgrade

The [T390](2026-12-29-air-targets.md) fifth pair selected URL0301's
second weapon without seeing any launches from it. Treat a bound
weapon without a call separately from an absent projectile. A
reviewer confirmed that the standard FAF unit starts with this
weapon disabled. The Back enhancement NaniteMissileSystem enables
it, and the corresponding removal disables it. Its work amount is
3,000, mass cost 800, energy cost 20,000 and normal construction rate
56. At full funding allow at least 536 work ticks after work begins.
The [enhancement table](../reference/fixtures/T306/enhancements.tsv)
records the item and dependency.

## Isolate the precondition

Repeat the [T357 enhancement procedure](../../tools/differential/enhancement.mjs)
with the actual task and normal funding. Do not enable a weapon directly.

* Use the T390 controller, seed, field, power station and commanders.
  Keep only URL0301 in the same lane at (212,16,108), yaw 270 degrees.
  At tick 5 provide army one storage and resources of 2,000 mass and
  50,000 energy. Apply the same grant to both arms.
* At 20 issue the enhancement through the standard script task in
  the treatment. Keep the other arm idle. At ticks 15, 25, 100, 540,
  580, 629 and 680 record installed state and work progress. Preserve
  the distinction between issued and completed. A grant or task
  alone is insufficient to claim an enabled weapon.
* At tick 630 introduce the same UEA0107 at (200,25,92) and issue
  the same crossing to (224,25,92). Sample health at 631, 660, 700,
  750 and 808. Cap at 810. Use identical timing in the idle trial.
* Pair ordinary and observed jobs in each arm. Verify every common
  marker, live state, scheduled report, view and ordered entry through
  the cap. Record shutdown tails separately. Require evidence that
  the item is absent in the control and installed before contact in
  the treatment. Count only intended airborne births from weapon 2
  with the verified selector, numeric slot, parent path, target,
  pose, direction and velocity. Record other calls separately.
  Flag the first incorrect observation in script time and the first
  differing live operation in completed-state time.

A passing treatment covers the enhanced actor only. Keep the original
T390 negative and the absence of an airborne launch in either
unchanged control. This trial does not cover removing the item, other
presets, or interruption during the upgrade.
