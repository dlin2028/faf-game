# T103 · The sampled removal followed a changed object

At 300, the twelfth of 14 objects disappeared. Its identifier
belonged to the ten changed by the two-model substitution.
Both readers of that substitution differed from the reference
only at check 300. Changing the other four objects preserved
all eight checks. A rule restricted to removals 10 and 11 fails.

## Prediction and observations

Use the [method](method.md) and [fixed plan](plan.json).
The recording has SHA-256
`dbbb07adee404ea12b246bdb3e9cd12bec5b1ebf84e3e926a402f48ad3de09bf`.
All [five arms](arms.tsv) used the same bytes. The four letters
denote the group model followed by the three distinct child models
in the T91 order. R means reference and G means generated.
The empty mount changed none of the providers.

| Arm | Changed updates at 113 | Contains the ID erased at 300 | Unequal checks |
| --- | ---: | --- | --- |
| Reference and empty | 0 | No | None |
| All three children | 14 | Yes | 300 |
| First model | 4 | No | None |
| Remaining models | 10 | Yes | 300 |

The clean and observed readers agreed in every arm. First require
14 continuous lifetimes in the control and child cases. The
[events](events.tsv) match one removal, inventory loss and offer drop
every third tick from 267. Both credits follow one tick later.
Movement started at 181 and work at 265. The [report](reports.tsv)
after 301 advances belongs to beat 300. Payment at 301 is a
separate event.

The first clean reader supplied its changed IDs at 113. Subtracting
those from the 14 yielded the predicted remaining set. The assessor
sealed both sets and the check prediction before reading the first
partial result. Both sets were reproduced directly in the later
readers. Checks for the remaining models even matched the all-child
values. Differences in state and army 0 view were confined to 113,
with view field 9 and only the specified updates differing.
The changed keys were identical between clean and observed play.
No key, public ID, original layout or model geometry is needed to
interpret the aggregate result.

## Independent checks and limits

One server stopped at 360. Its 370 advances left 373 state rows
per [reader](roles.tsv). The audit covered every common beat and
counted all 34 unilateral packets and 68 entries after the shared
ends across [45 comparisons](pairs.tsv). These totals count per
pair. The five observed readers supplied 1,755 samples. Each role
had the existing seven warnings, including the preferences fault,
and each differing reader reported its one checksum mismatch and
exited 1 as required by the method.

A separate verifier rejected 32 corruptions including an erasure ID
swap across subsets, missing sample, changed shared tail and use
of a report position in place of its beat. The [public tests](findings.test.mjs)
check the timing and aggregate relations. The raw joins stay private.

The result rejects both any substitution being sufficient and all
three being necessary on this recording. A fixed effect of the
remaining models would give the same result. Test a removal in
the opposite subset under a separate plan. This local synthetic
field used read-only reference data. It establishes no original-map,
standalone replay or multiplayer pass.
