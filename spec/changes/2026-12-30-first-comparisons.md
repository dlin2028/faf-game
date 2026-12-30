# T477 · First completed comparisons in an installed sweep

Use [T466](../reference/fixtures/T466/README.md) and the two
[T470 model loads](../reference/fixtures/T470/access.tsv).
The earlier edition failed before all four pairs could be read.
Keep those attempts as blocked evidence. Never score a newly
completed trial as a recovery from a measured state divergence.

## Plan and verification

On the existing `rerun` or `delta` command, allow a batch to
supply `firstRun: true` **in place of** `priorBatch`. Keep the
previous digest and at least one paired-edition batch. Reject
any other flag value, missing or multiple sources, duplicate
names or overlapping trial IDs across both kinds. Require the
same plan paths, regenerated scripts, verified tool identities,
unchanged installations and ordered recordings as every
current batch. Never switch to first-run mode on an exception.

## Counts

Report these trials in the ordinary report, cases, coverage and
incomplete list. In the comparison ledger, record the previous
score as null, all three comparison statuses as `new`, the
current live, ordered, strict and error counts directly and the
number of new trials. Neutrality for a new trial requires both
arms and equal common behavior on the reference and candidate.
The previous edition has no observations for these trials.
Without new trials keep the existing fields and categories.
In a subsequent sweep all completed trials have a baseline.

Verify with the eight newly admitted T470 recordings and all
1,410 comparisons with a prior installation. Keep strict tail
differences separate from live discrepancies, even if they
move in opposite directions. As a negative control, a broken
earlier directory on a regular batch must still fail.
