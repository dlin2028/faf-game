# T787 · Update operation coverage without erasing the installed baseline

Use immutable [T706 counts](../reference/fixtures/T706/operations.tsv)
and the same installed sim-132 provider. Keep all 675 ID and variant
rows and the original operation universe. Count one ID and mechanic
combination once. Use only the paired diagnostic recordings from T722,
T725, T726, T731, T732, T736, T740, T741, T763, T771, T778 and any
later explicitly listed groups verified against the same installation.

## Inputs and selection

For each trial bind the exact accepted ordinary and probe job IDs,
script digests, native recording digests, input manifests and reader
pin to its screened arms and reader tables. Reject duplicate or
missing IDs and mixed installations. Compare through the cap and
require identical live states, ordered data, all scheduled checks and
matching outcomes including unresolved armies. Check ordinary/probe
neutrality on each provider. A stopped diagnostic does not establish
a terminal result. Preserve unreported checks and later output in the
original evidence.

Join each accepted exercise by trial, registered ID, mechanic, stage
and scope. Carry the measured row count, comparison status and number
of unequal rows. Treat attachment differences separately. An exact
work measurement can coexist with an unequal watched pose. Never
promote an unobserved operation using a model load, slot watch,
unit presence, permission, queued order or unverified event.
A trial has to show the operation via its dedicated comparator.

Use an SHA-256 digest per enrolled arm to bind its screened observation
summary to its ordered exercises. Hash the UTF-8 JSON serialization
without whitespace of a two-element array. Use the tabular fields
of the arm before the digest as an array of strings first. Use the
ordered list of exercise rows as arrays of strings second. Both
arrays use the published column order, without headers. Validate
the allowed stage for each mechanic, pair identity and the live
receipt independently. The digest catches accidental substitution.
It cannot authenticate the underlying comparison.

## Output and sensitivity

Expose one deterministic TSV row per registered ID with sorted,
disjoint matched, different, blocked and untested lists. Use a dash
for an empty list. A demonstrated difference takes precedence over
a match. A measured match takes precedence over a former coverage
block for that operation and scope only. Retain the source record
for every change. Leave missing and zero-row exercises uncredited.
Keep separately named extensions outside the fixed denominator.
Report paired control repeats, earlier blocked cases, and new
measurements separately. Affected families and remaining gaps must
be recoverable without opening private captures.

Test an altered pin or trial ID, missing arm, skipped check,
inconsistent count, unsupported operation, control-only observation,
unobserved exercise and a conflicting measured result. Preserve the
baseline file, all existing tests and the original batch boundaries.
