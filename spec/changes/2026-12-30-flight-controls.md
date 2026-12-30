# Sim-99 · Load the ferry marker and preserve carrier controls

The first five-file candidate is the flight verification build.
For the installed edition also apply the [T447 activation rule](2026-12-30-activation-contact.md).
Use the [T445 beacon specification](2026-12-30-ferry.md#beacon-dependency)
and [T444 controls](../reference/fixtures/T444/README.md). Start with
the installed sim-98 recipe. Keep its controls and all earlier editions
available. Do not add any other registered, unqueried assets.

## Inputs

1. The additional model row is the one T445 consumer read from
   `meshes.scd`. Use its path, provider, version 5 and one slot in
   the model limit table. Require one origin bone named `Ferry`
   with zero translation and the signed rotation specified in T445.
   Rebuild the surface independently from the two supports, shoes,
   lights and bridge in the T445 marker generator. Keep the existing
   game packages responsible for beacon identity and materials.
2. Join [the T444 signed control tables](../reference/fixtures/T444/README.md#intervention)
   by group and digest. Verify the existing roster identity, scale,
   slot, selector, parent and signed rest transform on binding.
   Require all 35 flight channels and 22 URL0402 activation
   channels. Add the five groups to the same
   measured action pass that applies T437. Replace by slot and append
   new channels in ascending numeric order after the existing bindings.
   Keep the exact signs of the two group 120 channels only after
   verifying their whole-channel digests. Reject duplicate groups
   and slots, missing data, mismatched input shapes, other changes of
   sign and an unrelated action. Use no time-specific exception.
3. The only changed files relative to sim-98 are the one additional
   static model and five changed actions. Require byte equality with
   the T447 full activation result, the [T445 overlay](../reference/fixtures/T445/layers.tsv)
   and arm e in the [T444 layers](../reference/fixtures/T444/layers.tsv).
   Keep the 1,437 preceding model files, 330 unrelated actions,
   previous action durations, material and field data unchanged.
   Verify the independent encoder and the generated edition manifest.

## Acceptance checks

Build to a fresh path. Verify the installation first. Replay the
ordinary URA0104 job first with no diagnostic paths. Require the
shared marker read from installed content, no unexpected script
fault, and no differing live state, view, scheduled check or event.
Replay S24 through 19,419 and require all six timed results.
Repeat both ferry families, [the two-point route](2026-12-30-ferry-route.md)
and all 68 carrier tests. Compare every covered tick, actual controller
and consumer, ordered rows and each report. Retain missing reports
and reader tails separately. Also repeat the previous uninstrumented
comparisons, transport controls, combat, AI and long stock matches.
Any earlier live difference is a regression to investigate before
publication. A live pass establishes only the measured behavior.
