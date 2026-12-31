# T616 · Where the paired readers stop

Use the [end audit](../../../changes/2026-12-31-producer-suffix.md)
on each verified [T614 batch](../T614/README.md). From the repository
root run the following command once for each batch, keeping the
recording and input directory private.

```powershell
node tools/differential/end-report.mjs $batch $work
```

The [consumed streams](consumed.tsv) agree across all 1,918 recordings.
Together they contain 956,999 states, the same number of views, 20,494
scheduled checks and 12,331,528 ordered entries. These counts include
every tick through each reader's final state. Each reader consumed
the recorded advance count plus two ticks, counting the initial state
as tick zero. This rule is specific to the tested diagnostic profile.
These recordings end with an advance. Both armies remain unresolved.

The writer and each reader reported one startup warning per recording.
Use the [screened log receipts](startup.tsv) to verify the 28 older
pairs of writer and reader counts missing from their manifests.
The same check on the remaining manifests and the candidate logs
found no additional faults.

## Strict comparison

Only 24 recordings meet every strict condition. In 1,884 cases the
readers agree on every shared view and ordered entry. One producer
wrote additional whole views after the last consumed state. In 1,881
cases that was the candidate, in three it was the reference. The
other ten recordings lack eleven scheduled reports in total. Retain
the missing reports as failures even where all recomputed checks
match. Across the entire batch the differences after playback total
13,195 view rows and 105,936 entry rows.

## Timing control

The [UEL0001 control](control.tsv) lost a strict match between T606 and
T614. The T606 repeat had already shown the same surplus of one view
and ten entries. All four reads agree through tick 2,415, including
49 checks and 27,291 entries.

[Repeat both recordings](pilot.tsv) on the ordinary candidate and
then with the candidate reader's `--lead 1` launch argument. With the
ordinary limit of ten, the candidate produced ten more views and
100 more entries than it consumed on each run. With the tighter
limit it produced one more view and ten more entries. The respective
reference producers supplied nine and four additional views. Neither
setting passes the strict comparison. All consumed hashes agree.
Keep the ordinary limit for qualification.
