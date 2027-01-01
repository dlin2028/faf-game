# Naval rollout on generated terrain

Generate the [specified orders](../../../changes/2027-01-01-generated-yard.md) from the repository root.

```powershell
node tools/differential/main.mjs plan --family yardClearance --out out/yardClearance
```

The [reference](arms.tsv) and [sim-132 reader](readers.tsv) used seed
9821 and the same inputs within each pair. All 4 recordings matched through
their caps across 3,804 states and views, 80 computed and stored checks
and 285,748 ordered entries. Of 58,982 markers, 26,576 sampled slots.
The ordinary and instrumented scripts agreed on shared behavior. See
[loads](loads.tsv) and [post-cap differences](suffix.tsv). Each tail differed
and both armies remained unresolved. These local diagnostics used synchronous
reference logging and controlled map mounts. Hexadecimal poses use
binary32 XYZ WXYZ. Forward samples carry XYZ followed by forward XYZ.

[No Syrtis center](syrtis-rejected.tsv) met the depth condition in 478,170
trials. Supply the [pinned map inputs](yard-inputs.tsv) from the T677
fourteen-seat Neroxis field through `FAF_GAME_YARD_FIELD`. The local
scenario uses two seats. It does not exercise delivery or capacity.

The factory at (214, 25, 167) assigned the ship slot 12 at tick 13. All
1,369 attached body positions matched that socket. The paused fraction
held at 0.29037067294120789 during 211–225, then rose at 226. The ship
released at 690 or 705, first moved at 693 or 708, exceeded squared
separation 4.84 at 702 or 717 and unblocked the yard at 703 or 718.
Both branches [stopped](paths.tsv.gz) at (214.26345825195312, 25,
177.17892456054688), at 751 or 766. No collision, tread, random request
or late beam callback was observed.

Use [rest](ship-rest.tsv), [polls](timeline.tsv.gz) and [controller
stages](stages.tsv.gz). Apply the T722 timing with pod rate 5 and lift
goal 2(1−c) for input fraction c. Neutral aim reconstructs 22,971 of
26,576 readings. The remaining 3,605 concern released weapon slots 3,
4 and 8–12 starting at 691 or 706. Full aim rotations remain open. Both
installed comparisons matched those observed coordinates.
