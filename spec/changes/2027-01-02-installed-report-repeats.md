# T798 · Check the complete T710 pairs on sim-132

The original [T706 recordings](../reference/fixtures/T706/recordings.tsv)
include thirteen files with fifteen missing scheduled reports. Each
has a separate [T710 repeat](../reference/fixtures/T710/trials.tsv)
that was compared on sim-131. Use exactly those repeats and their
partners. Preserve the 2,180 earlier recording identities and verdicts.
The question is whether the later installed reader reproduces a
complete alternative pair for every case with a missing report.

## Join and compare

Join both arms by original file hash, job ID and script digest. Require
a unique match and check the cap and earlier report count. Select every
pair for which either original arm lacks a report. Reject an extra pair,
missing partner, unexpected script, changed earlier recording or a
different repeat. Keep T710's order, one ordinary and one probe arm
per batch. Use its saved job settings, repeat working directory and
closed sim-131 candidate for each batch. Verify the same package,
engine, command, map and scenario inputs before comparing.

Use the [installed sim-132](../reproduction/sim-132.md) with no
overrides. Run the complete group under the normal installation guard
with synchronous logging. Reconstruct the comparison from the closed
outputs in a separate directory. Recheck both raw file identities
without publishing either file. Apply [the report schedule](2027-01-01-native-repeats.md)
to the original sim-132 result and its new sim-132 comparison. Require
the same reference identity, script, ordered markers, states, views,
computed checks, ordered simulation entries and unresolved army state
through the scripted cap. For each repeated report require its own
measured beat, source and digest. For each earlier absence preserve
the actual prior advances and the count of advances remaining in the
new recording. No inferred reports are allowed.

Check strict agreement and later output separately. Report the first
difference in each stream after the cutoff even when the live result
matches. Keep any change in verdict against sim-131, the action paths
read, and the warning counts. If any guard fails, exclude the attempt
and retain its output. Check sensitivity to a substituted partner,
a missing or duplicated report and a changed reached beat or digest.
These are short diagnostic scenarios. Report recovery on a later
file cannot demonstrate a completed game or service replay exchange.

## Verify repeat identities before launching

T798 first selected two incomplete source directories for the same
jobs. The earlier saved sim-131 records correctly identified the
complete repeats. The runner checked the case labels and scripts
before starting the group but compared the earlier manifest with
the chosen source only after execution. The comparison rejected
the group at batch 172.

For an installed rerun, read the prior receipt, regenerate its job
and resolve the working directory's screened manifest for that ID.
Check the manifest hash against the prior record, job ID, script
digest, variant, cap and replay digest. Check the actual named replay
against the declared length and hash. Preserve the candidate's own
launch checks and the closed-output verification. For grouped reruns
all prior inputs must pass before the first candidate process starts.
A first-run entry has no prior receipt and retains its normal launch
checks. Do not treat a source discrepancy as a simulation failure.

Use synthetic two-arm inputs to substitute a different manifest with
the same job, an incorrect recording identity and different replay
bytes. Reject each before the installation or executable is needed.
Retain all job IDs in the incomplete receipt. Check that correct
bindings reach the next installation check even when the test supplies
no working installation.

Preserve the first 13 guarded batches. For each arm join the closed
receipt to the complete T710 file by digest and the original T706
case. Only eleven pairs match the intended source. Keep the other
two as excluded comparisons. Run those two pairs again with the
matching source directories, then rebuild and check the full report
from all thirteen selected pairs twice.
