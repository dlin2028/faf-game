# T517 · XSL0104 sinking and attachment controls in sim-110

Apply the [T516 experiment](2026-12-31-seraphim-cargo.md) to sim-109.
The [four treatments](../reference/fixtures/T516/files.tsv) separate
the helper's birth position and rotation from motion of the legs.
An accurate death root alone restores the ordinary two-scout state
but sends slot 6 above the waterline at tick 294. The resulting
45th helper call draws a wait in place of the observed lifetime.
The complete solution must restore both consumers.

## Construction

Keep the existing XSL0104 model, numeric parents, signed rest pose and
scale. Reuse the event control generator. Bind the [16 selected
contributors](../reference/fixtures/T516/inputs.tsv) to the model's
existing names, in group then numeric slot order. Check each against
the corresponding roster, joint, clock and channel. Expand each
constant column to the declared frame count. Read each other column
at its own sample index. Use left-to-right XYZ WXYZ as binary32 words,
preserving signed zero. Hash the expanded little-endian seven-word
rows against the input bindings.

| Action | Replace in place | Append in order |
| --- | --- | --- |
| 411 | none | 4, 6, 11, 18 |
| 412 | 0 | 1, 3, 6, 8, 11, 15, 18 |
| 414 | 3, 4 | 8, 15 |

Keep 411's existing root, torso and turret. Preserve all earlier
group 414 contributors. The new leg motion must use the held fold
before death. Keep group 413 and all unrelated action clocks and
tracks unchanged. No code in the simulation identifies a particular
rider, field, random sequence or tick. Leave the default build and
Player selection unchanged.

## Verification

Reconstruct all models and actions independently. Require exactly
three changed outputs with the T516 combined digests. Regenerate the
full provider twice from isolated specification inputs, check the
installation and reject it under the previous edition. Compare
the four ordinary and four observed cargo-loss runs, including
the common markers and every stored check, with no layer.
Check all 29 sampled contributors through the actual timer, helper
creation and attachment tick, and the clocks through final hold.
Distinguish the 230 early samples that require additional walking
controls in offline reconstruction. Keep the observed and ordinary
readers separate.

Repeat the matched transport releases, T114, T03, T04, T07, combat
checks and the paired suite. Include longer stock and AI runs and
any observed loss path using one of the three actions. Record every
regression, absent report, incomplete end and post-cap difference.
