# T643 · Recalculate satellite action bindings from measured selectors

Use the [T632 control measurements](../reference/fixtures/T632/controls.tsv)
for XEB2402 when a generated action runs on its retained model.
The unit, its provider, numeric slot, parent, raw rest XYZ and WXYZ,
binary32 scale, action group, frame count, duration and reference channel
digest must agree with the V2 attachment inventory. Reject ambiguous
or contradictory observations. Use only groups 304 and 305 and the
case-sensitive selectors for the unresolved model slots 0, 2, 4 and 6.
Keep the model inventory and every previous edition unchanged.

A matching digest-bound comparison still takes priority. With a different
generated action, select the measured track by exact name and compute the
ordinary action comparison. Hash the seven little-endian binary32 values
in XYZ and WXYZ order at every integer frame in sequence. Report an absent
track as omitted when a channel is expected, or none if neither has it.
An unmeasured selector without a trusted binding stays unobserved. Keep
clip timing separate. No model or original asset is needed for this check.

Rebuild both generated actions for sim-124. Require eight new comparisons,
no remaining unobserved channels, unchanged prior assertions for sim-119
and the same outcomes for unrelated groups. Flip a low bit of one B01
translation sample in memory and require a difference at its own numeric
slot. This tests action inputs only. It cannot establish controller
application, live playback, outcome parity or online compatibility.
