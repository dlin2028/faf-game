# T97 · A scheduled check changed on the removal tick

For this queue only, a mismatch followed removal in both observations
with a removal at beat 250. Both other checks at 250 agreed.
Payment one tick later did not account for the pattern.
This is a prediction about which *sample* differs. It does not
identify a field inside the engine or establish cause.

## Shift one request

Use the [frozen plan](plan.json) and [method](method.md).
Compare the unmodified private reference with three independently
authored child-model replacements together. The parent stays fixed.
Keep the 14 requests in the same order. Each case uses one recording
and six complete playbacks. The earlier row comes from
[T91](../T91/timing.md), without reusing its recording as a new trial.

| Request tick | First movement | Work starts | Removals, every three ticks | Event at check 250 | Unequal check |
| ---: | ---: | ---: | --- | --- | --- |
| 133, earlier | 134 | 218 | 220 to 259 | Removal 11 | 250 |
| 134 | 135 | 219 | 221 to 260 | Neither | None |
| 135 | 136 | 220 | 222 to 261 | Payment for removal 10 | None |
| 136, held | 137 | 221 | 223 to 262 | Removal 10 | 250 |

The request at 134 ruled out an effect that persists at 250
independently of the event. The request at 135 rejected a mismatch
on either removal or payment. Payment alone already failed on the
earlier row. The remaining prediction was a mismatch at 250 when
a different child disappeared. That prediction was fixed before
the final request. Both held child readers reported it and exited
with status 1. The recording placed that report after 254 advances.
Its measured beat was 250.

In all three new cases the only unequal live state and view occurred
at 113. The changed entries were 14 updates in lane e2. No army
digest changed. The first scheduled check after that split agreed.
At 250 the child and reference state and view still agreed even
in the held case. The worker, offers, stores and both payments
agreed on all 351 sampled ticks in each case. Every loss of a child
coincided with a lower offer. The mass and energy credits followed
one tick later. Comparing each queue relative to its order also
preserved its movement, work and payment sequence.

## Receipts and checks

[The screened observations](observation.json) include the held
prediction, recording digests, actual removal and credit sequences,
exit conditions and first differences. Read the three role markers
as group then the three child sources, R for reference and G for
generated. Each reader has a clean and a sampled execution. Each
had the same pre-begin preference fault. The two failed readers
also had the single reported mismatch. No other new warning
class appeared.

The first attempt to admit the 134 reference reader stopped in
preflight because a shared trial script changed after the recording.
No reader was launched. Restoring the exact pinned script,
rechecking the sealed inputs and revalidating the unchanged
recording reproduced its receipt. The new attempt used that recording.
No action, timing, tested input or rejection condition changed.

[The independent check](audit.json) parsed three native recordings,
1,114 advances, 24 server reports, 6,738 reader states, 144 reader
checks, 6,809 view packets and 26,848 ordered entries. It checked
all 12 role receipts. Each row lists the number of packets and
entries in clean then observed order. The six values for a pair give
the shared packets and entries followed by left-only and right-only
packets and entries. For the observer pair left means clean. For the
control pair left means the clean reference. Every shared packet
was checked including shared shutdown rows. Across 45 pairs,
121 one-sided packets with 242 entries were counted separately.
These totals count a shutdown row again if it appears in another
pair. No scheduled check or live sample was missing.

Run `node --test phase.test.mjs observation.test.mjs` to check
the public joins, phase classification, aggregate arithmetic and
rejection controls. The private audit used receipts for installed
dependencies. The coordinator rechecked the read-only identities.
The script marker establishes the child-type order, while entry keys
verify distinct lifetimes. This does not establish every child's
type independently. The field and forced stop were diagnostic.
No standalone, natural-ending, peer or service test is implied.

A separate check on another group, or another sampled beat with
the same independent inputs, could disprove a wider timing rule.
Before trying a correction, separate a change to the simulation's
record of a removal from a change to the observable lifetime itself.
Preserve the equality of work, credits and stores in either case.
