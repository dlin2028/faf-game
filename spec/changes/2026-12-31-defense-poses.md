# T573 · Separate live controls and wreckage frames for UEF launchers

Use the [two T570 pairs](2026-12-31-defense-transfer.md), starting
with the installed sim-115. Keep every unmodified input, command and
report. The changes below are disposable candidate tests. Require
the same controls in an independent reassembly before release.

* In `owners`, use the parent-relative binary32 XYZ and WXYZ from
  [unit-controls](../reference/fixtures/T570/unit-controls.tsv).
  Change UEB2108 slots 1, 2, 4–7 and UEB4302 slots 2, 3 in their
  most detailed models. Each parent is 0. Recompute world rest
  from the retained root in numeric slot order. Preserve the local
  names on all generated slots including the Lug aliases. Preserve
  both muzzle chains, model scale, geometry and all other LODs.
* In `motion`, also use the three opening controls from
  [inputs](../reference/fixtures/T570/inputs.tsv) and
  [values](../reference/fixtures/T570/values.tsv).
  Resolve by numeric slot. Preserve the current channel order,
  replacing the tracks bound to 1 and 2 on UEB2108 and appending
  slot 2 after slot 1 on UEB4302. Check the full little-endian
  binary32 sample digest before use. A singleton repeats throughout.
  Use 121 samples in 4 seconds and 81 samples in 0x402aaaab seconds,
  respectively. Keep both roots, muzzle tracks and UEB4302 slot 1.
* In `props`, also provide the per-slot inverse frames from
  [prop-controls](../reference/fixtures/T570/prop-controls.tsv)
  in the T566 order. Use the 3×3 axes and three inverse origin
  coordinates unchanged. Derive the fourth column as 0, 0, 0, 1.
  Do not take these frames from a moving unit.
* Reject a changed parent, missing participant, wrong scale,
  invalid slot, wrong sample count, wrong digest or unmatched
  transfer. Repeat ordinary and observed journals on each layer.
  Compare every state, scheduled check, ordered entry, actual
  query, projectile and post-transfer reading. Distinguish the
  selected emitter from adjacent slots sampled on the same call.

T570 measures opening, holding and reversing at the ticks that
matter here. Both ordinary sim-115 trials already match. Any
reduction in probe differences alone establishes a local pose
correction. It cannot be counted as a recovered ordinary replay.
