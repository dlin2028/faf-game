# T787 · Which operations have a measurement on sim-132?

Combine [T706](../T706/operations.tsv) with 33 ordinary/probe pairs on
the same installation. The [updated inventory](operations.tsv) counts
6,133 ID and mechanic combinations across 675 registrations. It credits
a measured scope for 2,726 combinations on 603 IDs. Another 3,307 have
no measurement and 100 remain blocked. There is no confirmed live
difference in these counted operations. This leaves the remaining
inputs, settings and action combinations open, including variations of
a measured operation.

| New measured operation | Count |
| --- | ---: |
| Factory production | 24 |
| Interruption | 16 |
| Repair | 6 |
| Reclaim | 4 |
| Capture | 2 |
| Movement | 1 |

The [53 changes](changes.tsv) cover 37 IDs. Each cites one or more
panel, trial and sequence references into [the exercise list](exercises.tsv).
Repeated observations of the same operation earn one credit. The three
newly covered IDs are URA0001O, URA0002O and URA0003O. T706 counted
600 IDs with a matched operation. Its broader exercised-ID measure
covers additional activity.

## Inputs

* Factory and movement trials use [T722](../T722/README.md),
  [T725](../T725/README.md), [T726](../T726/README.md) and
  [T731](../T731/README.md). The [land headquarters](../T785/README.md)
  add four previously untested interruptions.
* [T732](../T732/README.md) checks orbital release. The
  [T736](../T736/README.md) egg panel includes an XRL0005 probe
  without its last report. Both arms stay outside the count. The
  [T788 repeat](../T788/README.md) earns credit with all reports present.
* [T740](../T740/README.md) and [T741](../T741/README.md) exercise
  queues and travel. Keep the patrol extension outside the baseline.
  [T763](../T763/README.md), [T771](../T771/README.md) and
  [T778](../T778/README.md) cover service work and helpers.

[The 66 trial receipts](arms.tsv) identify the script, recording,
manifest, reader, event file and peer of each arm. Of 232 exercise
rows, 218 contribute measured observations, four lack a complete
pair, six exercise an extension and four have no observed result.
There are 11,384 unequal probe markers among 929,084 markers. Retain
the attachment discrepancies in the individual panels. No credit
for the affected poses follows from an exact operation comparison.

## Repeat

Use [the selection rules](../../../changes/2027-01-02-operation-coverage.md).
For a fresh capture, verify the observations against each private
trial receipt and the installed comparison before screening its
non-attachment exercises. Preserve their comparator order and use
one-based sequence numbers. Hash each enrollment with the exercises
in that order. Join the screened enrollment to each panel's arms
and readers. Run the following from the project root to reproduce
the summary, unit rows and individual changes.

```powershell
node tools/differential/operation-progress.mjs
node tools/differential/operation-progress.mjs operations
node tools/differential/operation-progress.mjs changes
node --test tests/differential-operation-progress.test.mjs
```

The tests alter a trial, pairing, installation pin, observation
stage, scope, count and completeness. They also replace a repeated
match with an empty observation and with a measured difference.
The difference takes priority.
