# T638 · XSL0401’s other death animation

Use the [T637 diagnostic](2027-01-01-storm-replacement.md) on its
separately named Syrtis field. Hold terrain, save, positions, factions,
damage, script bytes, recording horizon and engine fixed. Change the
integer match seed to select the other branch naturally. Keep the same
RNG calls, including choices which yield the same value. Do not inject
a choice or change a random return. Retain the original 9821 control.

The specification reviewer first screened seeds 9822 and 9823. Both
predicted choice 1. Following the predeclared search rule, take the
first larger seed predicted to give choice 2 and verify it natively.
The predictions alone do not establish branch coverage.

## Paired trial

Register only `storm-638-9828-a` and `storm-638-9828-p` for seed
9828. Regenerate the complete match input with the standard recipe,
changing the numeric seed in the match prefix. Require SHA-256
`26509751c8aecb3f64cc6632a7750ef6ad501df41c8fd9d5c39078e2c15b19f1`.
Reject an unexpected name, seed, map identity, prefix, script, mount
or replay identity. Require the same live records and common events
across the two versions before attributing observations to gameplay.

Check choice 2 and the actual group 436 load. Keep its observations
separate from group 435. The first reference probe requested slots
8, 2, 9, 6, 12 and 2 at ticks 9, 29, 30, 31, 32 and 68. Include
contributing parents, periodic controls, the last held frame and the
transition into XSL0402 at tick 68. Measure the first automatic beam,
target, impacts and damage. Preserve T637's distinction between
direct observations and calculated orientations.

## Sensitivity

Apply the measured changes to each unit separately and together
in private candidate layers. Reject incorrect slot order, a wrong
rest transform, binding the other clip, changing the clock or adding
the fitted head pitch as animation. Require exact marked events after
correction. Count absent reads separately. Preserve all post-playback
differences. A successful pair covers this branch, seed, script and
field only.
