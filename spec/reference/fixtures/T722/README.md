# XSB0201 builds XSL0202

Generate the [specified orders](../../../changes/2027-01-01-factory-clearance.md) from the repository root.

```powershell
node tools/differential/main.mjs plan --family factoryClearance --out out/factoryClearance
```

The [reference](arms.tsv) and [sim-132 reader](readers.tsv) used seed
9821 and the same inputs within each pair. All 4 recordings matched through
their caps across 2,204 states and views, 48 computed and stored checks
and 53,212 ordered entries. Of 36,225 markers, 18,304 sampled slots.
The ordinary and instrumented scripts agreed on shared behavior. See
[loads](loads.tsv) and [post-cap differences](suffix.tsv). Each tail differed
and both armies remained unresolved. These local diagnostics used synchronous
reference logging and controlled map mounts. Hexadecimal poses use
binary32 XYZ WXYZ. Forward samples carry XYZ followed by forward XYZ.

The builder attached the product at tick 13. The probe saw the parent at 14
and progress at 15. Pausing held the fraction at 0.48999962210655212 for
polls 211–225. It grew again at 226. Release came at 415 or 430, motion at
418 or 433 and the first [clearance reading](clearance.tsv) above the limit
at 425 or 440. The factory unblocked one tick later in each run. The
[longer trial](../T726/README.md) explains which rally order the getter saw.

The [controller samples](timeline.tsv.gz) index [poses](poses.tsv.gz) and
[stages](stages.tsv.gz). The factory used its creation orientation for the
first slot poll. From poll 6 use the body orientation. Apply pod Y rates 5
and 8 in tenths of a degree per tick. Slot 15 reached 90 degrees at 14.
Normalize using a rounded reciprocal length. All 819 attached poses matched
the socket. Start the lift at 0.5. Its goal is half the remaining fraction from
two polls earlier and its step limit is 0.1 times the completed fraction cubed. In
the paused branch hold the input at poll 208 through 226, then use 226 at
227. The inferred goal is distinct from the observed position.

For 65 contacts the point samples equal the next poll while the callback
body is earlier. [T726](../T726/contact548.tsv) supplies the missing polls
after the two final contacts. Of those 20 points, 16 match before foot
control and four require adjustment. Including the earlier 604, 608 adjusted
points retain observed XYZ and forward with full post-foot rotation open.
The [counts](pose-check.tsv) precede that extension. No late beam callback
was observed.
