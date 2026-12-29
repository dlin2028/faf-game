# T333 · Roster selection for paired damage trials

Use the [T306 screen](../reference/fixtures/T306/method.md) and the
installed V2.2 audit for the package being exercised. Retain one
decision per registered ID in T306 order, including all variants.
For the first flat-ground screen choose base units whose measured T06
layer is Land at technology 1 through 3, with an observed model,
a valid root, no listed shield, and no commander, experimental,
nuclear, strategic or external factory behavior. These are the limits
of this test cohort. Keep the reason for each deferred ID. Unknown
eligibility and a missing model must never count as passing trials.

Prioritize first unequal ancestors affecting damage or destruction,
then loaded differences affecting another role, the other structural
differences, and remaining controls. Choose a root-to-point path
by the first such ancestor on its model and scale. On a matching
model choose the root. Include every contributing parent and keep
numeric order along the route. Do not add an invented name when no
selector exists. This sampling choice is a diagnostic observation.
Only a measured gameplay read can establish actual use of the point.

A nonzero unsigned 32-bit seed selects a reproducible tie order,
start tick and spacing. Keep the match seed 9821 and the existing
flat field. Schedule consecutive groups of one to eight actors,
each with one ordinary script and one probe script. Record the
original roster index, group, concrete input, path and priority for
every selected ID. A limit on group count must leave eligible but
unscheduled actors visible. Recompute the ranking against the
selected installation after each provider update. Do not skip
previously failing IDs or assign an alias the result of a different
actor.

Check coverage using the actual generated scripts and ordered events.
Require a real nonlethal and lethal damage attempt, preserving the
actual health response, callbacks, destruction, disappearance and
site reads as distinct observations. A command that has no effect
cannot establish a damage or destruction pass. A helper returning
no target or a missing observation must remain visible. Compare
the pairs with the same T305 identities, six entry types and caps.
A surviving marker or incomplete scenario is a separate result.
Exercise seed stability, another seed, controls, inherited slots,
deferrals, group limits, duplicate or malformed candidates and the
identity of regenerated jobs.

## Batch identity

`plan --family injury` alone regenerates the two pilot pairs in
[the protocol](../../tools/differential/INJURY.md). With `--seed`,
`--kit` and `--pin` plan the roster screen. Use a zero-based
`--offset` in groups and positive `--batches` to select a
window without reordering, changing actor cells or advancing
the generator differently. Omit both to plan all groups. Reject
a start beyond the last group, an empty selection and options for
a different plan. Report every deferment, scheduled ID and
remaining eligible ID in `selection.json`. A case carries the seed,
window-independent group index and the first twelve hexadecimal
digits of the ordered inputs' SHA-256 in its label. Use the full
manifest and script hashes to validate every actual comparison.

In this screen reject a repeated actor ID within the same group.
The per-slot comparisons use the unit ID and numeric slot as a key.
Require routes to progress from root to larger slot numbers. Reject a
repeated cause on one actor or a cause outside the selected model.
Accept measured signed selector text on a game read and retain the
exact spelling. Record negative numeric selectors as special arguments
without assigning them an ordinary slot. Spawn maximum health must
be finite and positive. Preserve a missing callback, a skipped
attempt and an actor present at census as separate observations.
An actor may be dead but still have a position before destruction.
