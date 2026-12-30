# T469 · Exercise uncovered land actors

Extend the [T333 damage trials](../../tools/differential/INJURY.md)
to registered IDs without a matched or unequal operation in
a named [coverage ledger](../reference/fixtures/T461/operations.tsv).
These are untested candidates. An operation counts only when its
event or state is observed. A script or a model load cannot
supply that credit.

## Selection

Use `plan --family injuryGaps --operations <tsv> --seed 3840` with
the verified installation, pin and ordinary plan output options.
Require one row per ID in T306 order. Each of matched, different,
blocked and untested is a comma-separated list or a single dash.
Require each mechanic declared by the audit exactly once on each row.
Retain the source table digest, installation identity, eligibility
and reason for every exclusion. Keep the original T334 selection
and its seeds unchanged.

Take the base variant, Land as the only declared layer, no blocked
operation or unresolved model, a positive model slot count and
both damage and destruction untested. Reject invulnerable actors
from this health-loss test. Rank candidates with a declared
civilian role first, other land installations second and volatile
or strategic installations last. Use the T334 seeded tie breaker
then roster order within each class. Pack up to eight per trial.
Separate classes so a new high-impact death does not remove an
unrelated civilian. For each actor poll numeric root zero only.
No selector name is inferred. Preserve the T333 placement,
health-scaled hits, sampling order and callback instrumentation.
Use its seeded start, span, stride and 240-tick limit from T334.
Compute IDs from the seed, global group index and input digest.
Require identical scripts when selecting a window with `--offset`
and `--batches`. Reject invalid seeds, empty or out-of-range
windows, incomplete actor lists or malformed ledgers.

## Measurements

Prepare both arms on the same T305 flat field with simulation seed
9821. Trial seed 3840 controls actor order and hit timing only.
Verify the writer and reader, all 241 states, five scheduled checks,
views, ordered entries and shared events per recording. Compare the
time and amount of both hits, health, death and removal separately.
Record the first difference and the actual reads. Retain reduced
groups for failing or blocked actors and preserve the original
group as evidence. Do not credit an absent callback or skipped hit.
Count exercised actors, observed operations, blocked attempts and
untested cases separately. Treat differences after beat 240 as
reader-tail evidence. A neutral ordinary pair with identical checks
can still have different probe readings.

## Observer lifetime

The writer can dispose surviving actors after it reaches the requested
cap. With an unbounded observer this emitted three extra OnDestroy
markers in group 18 at tick 252, reproducible on a new recording, and
two in group 19 at tick 250. The reader did not emit them. Preserve
the rejected recordings and keep the original generator reproducible.

Give the seeded gap planner an optional `--bounded` flag. Use it for a
separate pair of recordings per group, with fresh IDs. Limit logging
by the diagnostic lifecycle wrapper to ticks through the cap inclusive.
Always invoke the original callback and return its results, even after
the cutoff. Keep all actor and input choices, ordinary script bytes,
live checks, reader tail comparisons, reference admission and fault
reporting unchanged. Report any reference-side wreckage failure,
including the one on URB3103 in group 18. Use a surviving actor's
actual final health and death state when grading lethal attempts.
Never infer successful destruction from the amount submitted.

## Reducing a failing group

Allow one selected group to retain only a named actor or omit it.
Use `--only ID` or `--except ID` with an explicit one-batch
window. Preserve the surviving actors' original cell coordinates,
first and second hit ticks, relative order, cap, route and observer
mode. Keep the seed and source coverage fixed. Generate fresh case
identities covering every input. Reject ambiguous selections, empty
windows, an ID outside the group or duplicate cells. Rescore both
ordinary and observed runs. Other actors' entity numbers and the
global random stream may change when a group is reduced.

Use this to test XAC1401 and XRC2201 individually. Omit URB3103
from one group 18 recording pair and test it in its own pair.
Keep a reference that faults as blocked. A pass by the rest of the
group does not establish parity for the omitted actor.
