# T347 ground motion, contacts and terrain crossings

Use the [screened method](../reference/fixtures/T347/method.md) and its
[ordered drivers](../reference/fixtures/T347/drivers.tsv) and
[parent routes](../reference/fixtures/T347/routes.tsv). These supply the
pinned Actor Lab field, script tick schedule, model, scale and selector
rules for the crossings family. Start with watch-flat, watch-slope and
shore. Keep watch-wide separate for follow-up. Preserve pre-existing
family inputs and event definitions. No provider changes.

Generate -a and -p twins in that order. Log native entity ID, registered ID
and spawn XYZ. Log each clear and following move, replacement or stop
separately, in driver order. The -a variant ends there except for the
common end marker at 299. Only -p wraps existing callbacks after spawn and
samples ticks 5 through 298 before orders. Record owner XYZ, WXYZ (Lua
index 4 first), Moving, layer, ground and surface Y, optional Animator
elapsed seconds, displayed rate and duration, world bounds and each
route slot's world XYZ and forward XYZ. Keep exact numeric strings in
the comparison. Mark unavailable clock values with dashes. The Animator
reading alone cannot prove clip identity or signed travel. Keep attachment
roll, fractional local controller contributions and consumer stages outside
the observed callbacks open. Join static transforms by ID and slot to
V2.2 controls. Never use these world samples as generated animation data.

Retain callback order, name and inputs including local contact and world
terrain coordinates. Distinguish motion, layer and terrain changes. For
opaque values retain only the Lua type. Forward original arguments and
return values. Do not add watches. Align by tick, actor and observation
within each tick while also comparing the full event order. Reject a
missing reference actor, site, command, mandatory sample, finite component
or end. A candidate change or omission is a difference. Attribute each
point to its own slot and the first differing measured ancestor along
each terminal path. A numerical sample or an absent callback supplies
no evidence of a contact decision.

Report motion only with displacement toward a requested target and Moving.
A turn needs a changed heading and progress toward the replacement.
Distinguish a dry approach, refusal to move and a dry-to-wet layer
transition, then report the return independently. Distinguish level
traversal from climbing across X 48 with measured terrain gain. Require
motion at interruption followed by a stationary tail to score a stop.
An already stationary actor cannot qualify. Score measured obligations
per actor. Keep unexercised stages unobserved and command markers
separate from movement. Check probe neutrality with ordinary twins
through the existing comparison. No result establishes a natural finish.

Exercise deterministic generation and rejection of wrong tick, site and
slot. Mutate a parent component, drop a callback and vary turn, stop,
shore and slope responses to ensure first differences stay local and
equal blocked or inactive trajectories cannot pass as successful actions.

## Reproduction and reporting

Run `node tools/differential/main.mjs plan --family crossings --out NEW_DIR`
and the [ordinary paired procedure](../../tools/differential/README.md).
Run `node --test tests/differential-crossings.test.mjs`. Reference
[pins](../reference/fixtures/T347/pins.tsv) cover all six jobs. The
[observations](../reference/fixtures/T347/observed.tsv) show 449 contacts,
eight traversals and four dry approaches ending short of water. A dry
approach that stops before replacement is reported as stopped-on-land.
That observation leaves the exact pathfinding reason unresolved.
The first Moving tick and first progress toward the goal are separate.
Settling requires at least two terminal samples at identical XYZ with
Moving false. Heading uses projected forward. The replacement leg must
reduce squared horizontal target distance from its pre-order value.

The report keeps full ordinal marker differences in stages. For these jobs
alignedStages also joins each actor's readings by script tick, stage, slot
or callback name and selector, then by occurrence. Exclude the end marker
from these per-actor counts. Missing and extra count unmatched reads on
each side. Changed counts unequal values under a shared key. The sum is
different. A callback discrepancy can thus affect the ordered count without
changing any measured body. In each trial events.crossings retains per-actor
counts, command and motion distinctions, sampled transitions and first
differing points per path. These observations do not establish local causes.
