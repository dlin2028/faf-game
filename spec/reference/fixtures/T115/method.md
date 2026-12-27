# T115. Which model changes Outer Beacon at 21,518?

The [fresh A29 sim-34 server](../T111/method.md) ended at 36,031.
The [earlier sim-32 server](../T86/fresh.tsv) ended at 49,427. Both
used the same match bytes. Their first unequal state occurs at 21,518.
The first unequal scheduled check is at 21,550. The winning team
changed from 3 to 2. These observations select this experiment.
They give no ground truth about the original game.

## Inputs

Use the [T101 admission rules](../T101/method.md) with the following
replacements. Keep the exact A29 match
`0875c2e9ca96ae1aeb48248e82303c6f8a67586a08b7805b18668ed5634f644b`,
eight AI seats in order, seed 4165, speed 10 and default command lead.
Use the unchanged [ordinary server](../../../reproduction/pins.json).
The only time change is `--stop-beat 21600`. Allow 7,200 seconds per
run. No network, original data, test script, extra mount or modified
tool. Keep a separate empty profile, vault, temp and output per pass.

Use [sim-33](../../../paint/d11/edition.json) as B and
[sim-34](../../../forms/sim-34/edition.json) as T. Both are historical
launcher profiles. Verify the full manifests, every file, ordered
mounts and tools before and after each role. Require exactly the
[three replacements](../../../reproduction/sim-34-changes.tsv).
For a combination take whole authored model files and their manifest
rows from the indicated parent. Keep all other bytes and paths.
Compute each combination's expected manifest before running it.
Use separate physical copies for hybrids. Never alter an installation.

## Controls and predictions

Reread the historical A29 game and the new A29 game, check each
recording against its capture and reopen both terminal results.
Run B and T first. They may overlap in isolated directories. Require
B to reproduce sim-32 and T to reproduce the fresh sim-34 result
through 21,600. Stop on identity, input or prefix drift.

Require natural exit zero at the requested cap, no game end,
`stoppedBy=--stop-beat`, no error, 21,601 consecutive states and
433 checks starting at zero. Require one selection of source zero,
21,600 to 21,699 single advances and only checksum reports otherwise.
Reopen each recording independently to physical EOF, including the
last advance. Check setup and control against the match. Compare
the ordered non-report commands through the cap. Verify every
observed report against its own computed digest, measured beat,
order and delivery window. Record all missing and surplus reports
separately and reject strict equality on any recording gap.
Never infer a missing delivery time.

Predict B and T agree on every state through 21,517 and every check
through 21,500. Predict 83 unequal states and two unequal checks
thereafter. Compare the checks at 21,550 and 21,600 explicitly.
Keep the observed prefix and this prediction separate from claims
about unobserved play.

## Interventions

Test all six nontrivial choices among the three changed models.
The table specifies the complete plan in advance. Each row names
the files taken from T. All remaining files come from B. Run paired
complements only after both controls qualify. Pairs may overlap.

| Pair | One file | Its complement |
| --- | --- | --- |
| 1 | URS0201 | URA0104 and XEA0306 |
| 2 | URA0104 | URS0201 and XEA0306 |
| 3 | XEA0306 | URS0201 and URA0104 |

The first two [historical errors](../T100/error-order.tsv) concern
[URS0201](../T100/requests.tsv). The primary hypothesis predicts T
exactly when that file comes from T. The alternative single-file
predictions follow the corresponding columns for each other model.
The error order supplies no beat. Test both presence and removal.
Classify by equality of every state through 21,518, then require
the same parent for the rest of the prefix and both later checks.
Report a third history, change of classification or split state and
check result as a rejection. Keep all predefined cases. No new
subset search or substitution is permitted.

Count warnings by category and exact requested name. Separate the
profile startup warning. Compare actor and API evidence with
[T110](../T110/method.md#outer-beacon) only where the ordinary
recording and observer agree. A disappeared warning cannot establish
a positive call. A change of file cannot distinguish a new name
from the rest position, parent, downstream effects or timing.
Require an independent second count of all 8 × 21,601 states,
8 × 433 checks, report defects, input identities and classification
before assigning a cause at the file level. Publish sanitized
receipts, counts and disagreements only. A result covers the measured
local prefix. It cannot establish original-map, service or replay
compatibility, or explain a later winner by itself.
