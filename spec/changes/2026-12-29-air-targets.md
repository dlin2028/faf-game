# T390 · Automatic fire against a moving aircraft

The [T338 decisions](../reference/fixtures/T338/decisions.tsv) defer
121 weapon declarations for airborne targets. Keep that screen unchanged.
For every such declaration report its one-based weapon number, prior
observation, platform, variant and the reason for inclusion or deferral.
Start with base IDs on Land, excluding aircraft motion and beam emitters.
This selects 31 projectile mounts across 28 distinct actors. Preserve
their full ordered runtime inventories. A declaration or prior call
cannot substitute for a live birth from the selected weapon.

## Paired inputs

Use the [stationary fire](2026-12-29-stationary-fire.md) rules, registry,
power source, initial commanders, field and seed. The following changes
are specific to this family. Freeze the original T338 and T343 scripts.

* Use UEB2104, UAB2104 and URB2104 for the pilot. UEB2104 has an
  earlier recorded birth. Order remaining eligible IDs by descending
  maximum automatic range then ascending ID. Isolate any radius over
  64 and use up to three actors per remaining job. Put singletons
  at X 44. Fill other lanes at X 44, 128 and 212, all at Z 108.
* Use a uint32 xorshift with left 13, unsigned right 17 and left 5.
  Begin at nonzero seed 390. Draw once per job for start tick
  18 through 26 inclusive, then twice per actor. Choose the initial
  sign by low bit, positive for one. Use yaw in degrees from the
  ordered list 0, 45, 90, 180, 270, 315. Draw before duplicating
  the job as ordinary and observed. Keep the simulation seed 9821.
* At the selected start spawn a UEA0107 at the signed X offset 12,
  Y 25 and Z offset −16 on Air. Use hold fire immediately. Issue one
  move to the opposite X offset with equal Y and Z. Reject another
  lane or an opposing commander within the maximum automatic firing
  radius of a shooter. Check both ends of the commanded segment and
  the closest interior point. Reject shots without an eligible route
  at the initial planar distance of 20. Actual aim can change while
  the target moves. Keep the ordinary fire and acquisition decisions.
* Use the T338 health samples and the cap at completed state 200.
  Compare spawn and move inputs in both scripts. In the probe also
  read the selected target's entity, layer, XYZ and WXYZ immediately
  before the projectile creation call, retaining the existing shooter,
  muzzle, projectile, parent and velocity records. Reorder Lua XYZW.
  Distinguish missing targets from other targets and confirmed Air
  targets. Observe without forcing a selection or a shield state.

## Scoring

Read both recordings with the pinned reference and installed candidate.
Use the existing live, scheduled, tail and event comparisons. Require
the paired scripts to have the same common behavior for each provider.
Credit a selected mount only with a witnessed creation and birth against
the intended airborne target. Record misses, secondary shots and
unexpected target changes separately. Report reference and candidate
differences even if they occur between scheduled checks. An absent
packet remains missing. Keep complete matches separate from capped
equality. Retain the first disputed input and operation, then replay
a single affected lane with the same geometry and timing if needed.
Reject a changed command, unknown slot or unsupported binding as
positive launch evidence. Test a deliberately changed target coordinate
and a reordered selector against the comparator.
