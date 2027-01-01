# T710 · Repeat recordings with complete checks

Across the [13 paired trials](trials.tsv) the original writers
stored 207 of 222 scheduled reports. The repeat writers stored
222 of 222. All [15 reports missing from the originals](reports.tsv)
were observed in a separate recording after zero to six further
advances beyond their labelled beats.

All 26 repeat recordings matched the installed sim-131 reader.
Compared with their earlier [T684 recordings](../T684/recordings.tsv)
on sim-130, the trials agreed through 10,026 states and views,
222 computed checks, 180,954 ordered entries and 77,905 markers.
Neither army had a resolved outcome. Twenty-five repeat files
differed from the earlier recordings in at least one stream beyond
the declared cap. Between readers of the **same** repeat, only
the late rider probe and the URS0201 water probe agreed strictly.
These results leave the strict verdicts of all earlier files intact.

Eight pairs reuse the earlier independent repeats identified by
`source`. The other five repeat [the original jobs](../../../changes/2027-01-01-native-repeats.md)
with synchronous logging. The first [URL0303 and URS0201
attempts](partial.tsv) stored only 39 of 42 reports. Both URL0303
recordings missed beat 500. The ordinary URS0201 recording lacked
beat 450. The four files agree on 1,904 live states and views, 42
computed checks, 17,516 ordered entries and 13,070 markers. Retain
them outside the complete group. No trial changed an earlier tape.

## Reproduction

Regenerate each ordinary and observed pair from the same case
inputs and verify script digests. Keep the earlier batch and
reference directory. Follow the [paired procedure](../../../../tools/differential/README.md)
for a new batch with the repeat reference directory. Check each
pair separately, with the ordinary job ID first.

```powershell
node tools/differential/repeat-reports.mjs $oldBatch $oldWork $newBatch $newWork $ordinary $probe
node --test tests/differential-repeat-reports.test.mjs
```

The command validates both pairs, their native report values and
the complete input records including map files, ordered mounts and
tools. `later` identifies each stream's first differing tick between
runs beyond the cap. A dash means no difference. The command exits
unsuccessfully on incomplete repeat reports and includes their
missing beats in the output. Keep this controlled recording profile
separate from service games and final match outcomes.
