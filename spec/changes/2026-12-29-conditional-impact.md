# T437 · Timers under held and static poses

Extend [T422](../reference/fixtures/T422/README.md) and
[T421](../reference/fixtures/T421/README.md) with two independent
test series. Keep the same pinned engine, paired ordinary and
observation modes, FAF 3840 runtime and actor fields. Use seed
437. Vary the number of earlier scouts lost from zero through 16
in ascending order in each series. Keep the first result including
failures. Run the first two pairs per series as a pilot. Use the
remaining 15 for coverage and keep their reports separate.

| Family | Subject | Operation | Observed paths |
| --- | --- | --- | --- |
| `foldPilot` and `foldTimers` | UAL0303 | T422 URA0104 pickup and loss at tick 250, flat field through 500 | 0, 4, 5, 9, 10, 13, 14 |
| `trailPilot` and `trailTimers` | URA0302 | T421 airborne spawn and impact over water, beach field through 450 | 0 through 4 |

For cargo keep the existing large seat request and verify actual
parent and seat. Record each selected water point and its order,
the body, available phases and signed pose samples. For URA0302
require five slots with parent 0 for all four nonroots. Keep the
initial heading and height, effect callbacks and random draws
under the existing test protocol. Preserve the inputs and job
digests for all earlier families. Include a versioned job ID and
reject a mismatch between its fields and the expanded job.

A pose difference is an observation. Record a live divergence
only after comparing the complete ordinary streams including
checks. Record missing timer selections and interrupted recordings.
Do not infer unobserved effects from a loaded model. Keep probes,
comparison tails, incomplete jobs and terminal results separate.

Compare the [S30 single point](2026-12-29-fold-at-rest.md) against
the two complete leg chains. Group 88 supplies 4, 5, 9, 10, 13, 14.
Group 87 then contributes on 4, 9, 13 only. Preserve every earlier
track and its order. Test the signed samples and order against the
[T435 controls](../reference/fixtures/T435/S30-20149.md). Identify
which siblings were actually selected in these new trials. Compare
the [S51 point](2026-12-29-trailing-point.md) with siblings only
when supported by observed behavior.

## Pilot decision

The first two URA0302 pairs exercise slots 0, 1, 2 and 4.
Pilot zero first reads slot 2 at script tick 11 following water
impact at 9. Its reference XYZ is 127.78417205810547,
12.208742141723633, 191.66903686523438. With the S51 correction
alone the read is 127.43849182128906, 11.989792823791504,
191.67819213867188. The ordinary run diverges at 19. The
differing point on the second pilot coexists with aligned states.

Restore the confirmed aircraft exhaust points 1 and 2 from
[V2](../v2/attachments/controls.tsv) using the current root.
Test slot 3 separately once a recording selects it. It is the
other static contrail child with the same parent and scale. Require
the selected and unselected points to be reported separately.
Keep all five names, counts, signed rotations, topology and
independent surfaces unchanged except for the measured local
and derived inverse bind values. Preserve earlier editions.

## First extension

Two prior losses select URA0302 slot 3 at script tick 15. The
measured read is 129.21434020996094, 11.999247550964355,
192.38847351074219. Complete the four-child comparison with
the V2 rest for `Contrail_Right`. Preserve the sim-97 root.

UAL0303 uses group 86 in some of the new cases and group 87 in
others. Keep both paths separate. Test slots 4 through 5 and
their descendants under the observed controllers. Do not assume
that either death group can stand in for the other.

## Second UAL0303 death action

In the expanded cargo series, the first ten prelude variations
collectively exercise the group 86 root and all eleven contributing
descendants through sampled controls or timer calls. Use the
[T437 bindings](../reference/fixtures/T437/ual0303-86-timer-inputs.tsv)
and [408 signed keys](../reference/fixtures/T437/ual0303-86-timer-values.tsv).
Replace the existing root track and append the other eleven
slots in numeric order. Use measured names on slots 0, 1 and 6.
For the remaining numeric slots retain the existing generated
labels. Reuse the actor's signed rest and exact parents. Require
V2 agreement on every binding, 34 frames and the existing duration.

Use group 88 followed by the death action selected at runtime.
Keep group 87 unchanged from the completed T435 test when adding
86. Compare each observer to its original sequence of selections,
poses, checks and losses. Confirm simulation effects on ordinary
runs. Include controls that never select a changed leg.

Group 86 slot 3 has a negative quaternion dot at frame 23.
Require the complete measured sequence to hash to
`9ce95b41ed7048a4ef40397cfe17e73a30290472a2b181a8b9b019efcea2e0c1`
using the [same signed gate](2026-12-29-consumer-controls.md#rotation-signs).
A one-bit change must fail. Reject a missing track. Do not
broaden the exception to other actions, units or prior editions.
