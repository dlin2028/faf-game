# T427 · Repeat paired trials across installations

Use the same case definitions, engine, screened references and recordings
for both editions. A local JSON plan names the earlier manifest digest and
an ordered list of batches. Each batch has a unique simple name, a case
directory, a work directory and the earlier candidate directory. Resolve
paths from the plan file. Keep private roots outside the published results.

In `rerun` mode, run each batch on the supplied installed provider in a
fresh directory. In `delta` mode, require an existing candidate directory
for each batch and reread it without launching a game. Require a separate
output tree. Reject unknown fields, duplicate names or trial IDs, diagnostic
layers, a missing or changed case, the same installation twice, or an
unverified engine or installation. Verify generated jobs and scripts using
the plan reader. Check each edition's identities, files, scheduled checks,
recordings and expected outcomes with the existing batch comparison.
Never merge the original and the repeat of a case into the same total.

For each arm report live, ordered and strict agreement separately. A pass
on both sides is a match, a new pass is a recovery, a lost pass is a
regression, and two failures remain different. Report both first unequal
live operations and both first unequal ordered observations where present.
Keep failed neutrality checks visible. A pair that changed behavior under
the probe cannot confirm a live cause by itself.

On a launch or comparison error, identify the unfinished batch and its
remaining arms, keep prior completed results and return failure. Retain
the detailed local error separately. Do not record unmeasured cases as
behavioral differences or claim complete coverage. With all batches
complete, recompute the aggregate comparison and operation coverage with
the ordinary report functions. The current manifest must agree in every
batch. Preserve post-terminal rows separately.

Test a recovered observation with unchanged live states, a lost match,
a duplicate, a mismatched pin and an unfinished batch. Check the read-only
path on an installed pair and replay a fresh batch against the same
recordings. Run the same checks after moving the plan and its input tree
together.
