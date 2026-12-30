# T473 · Shared land root transforms

Use the deterministic [T469](2026-12-30-uncovered-land.md)
roster and the actual ordinary and observer model reads. The 173
actors have 14,482 measured root positions and directions. This
includes the original fault on URB3103. Distinguish a reference
fault, an actual named read, and a pose polled by the observer.
The two live failures isolated so far are [T471](2026-12-30-civilian-mount.md)
and [T472](2026-12-30-civilian-death.md). The two missing models
have a [separate requirement](2026-12-30-land-models.md).

Resolve each actual shared path using [the roster](../v2/attachments/roster.tsv)
and [local controls](../v2/attachments/controls.tsv). Group aliases
by model and scale, and verify the unscaled slot-zero values agree
before merging. Preserve each actor's own scale. Only positive
loads with measured rest differences on generated models may change.
The initial sim-102 comparison finds 135 different installed roots
including XAC1401 and XRC2201. Keep the two unit-package models on
the winning FAF provider. Match the observed selector where one
was used, numeric slot 0, parent −1, signed local XYZ and WXYZ,
including small residuals. Check the final binary32 values. Recompute
parent-relative frames in order. Preserve the project's independent
geometry and unused neutral links, all tested selectors, local child
offsets and lower details. For XAC1401 retain the existing UAC1401
selector and civilian mount design. Check XRC2201 against the
isolated two-file test. Preserve other editions and unsupported
paths. Limit the decoder grammar to the declared hierarchies.

Compare a generated model intervention with the original-input reader
and the unchanged sim-102 provider. Check generated file identities
and every live stream through the cap. Compare root observations per
actor and stage. Keep action-dependent differences separate and record
post-end behavior. No role is established by a name alone, and a
sampled discrepancy alone does not establish a desync. Require
ordinary and observed regressions on an installed edition before
crediting an installed fix.
