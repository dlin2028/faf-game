# T87 · Remaining final1 differences on FAF 3840

**Six groups cover all 971 differing live updates and 231 later updates.**
D and EF cover 351 live and 87 later rows. [T88](#proposed-t88-comparison)
could test these three single-track clips while keeping both FAF models fixed.

## What the comparisons establish

Both [T85 sim-32 readers](../T85/ordinary-readers.tsv) repeated the five
complete [T80 N1 files](../T80/streams.tsv). Across 15,530 live and 3,938
later updates, 24 keys on 21 objects differed from R. Eleven live differences
were unit updates. The rest were entity updates. States 5–72 and views
5–73 differed. Check 0 agreed. Both readers reported one mismatch at 50
and exited 1.

Each row below names a [T76 substitution](../T76/interventions.md) over R.
Each reproduced the C12 differences on its own disjoint set of keys and
beats. Counts are live through 60 / later through 73.

| T76 pass | Inputs | Keys | Differences | Value still open |
| --- | --- | ---: | ---: | ---: |
| 03A | XES0307 | 4 | 224 / 44 | 0 / 0 |
| 03D | UEL0401 | 4 | 185 / 50 | 110 / 26 |
| 03EF | UES0401 | 3 | 166 / 37 | 110 / 26 |
| 06HIJKL | XEA3204, XEB0104, XEB0204 | 8 | 186 / 39 | 0 / 0 |
| 05PQ | UEL0301 | 2 | 110 / 26 | 68 / 26 |
| 05BCN | XEA0002, XEB2402 | 3 | 100 / 35 | 0 / 0 |

The [intervals](attribution.tsv) join [T76](../T76/identity-keys.tsv),
[T80](../T80/keys.tsv) and [T85](../T85/ordinary-keys.tsv) by lane,
hexadecimal ID and inclusive beat. S denotes sim-30. On `same_S` rows
C12 and sim-32 both retained S. On `open` rows both differed from S and R.
Their mutual equality is unknown on these 288 / 78 rows. The partition
does not predict the effect of a new substitution on sim-32.

`S_only` marks four beat-5 rows restored by C12. `fixed` marks the G group,
56 / 11 rows restored in sim-31 after [T78 S02](../T78/stationary-effects.tsv)
matched R in isolation. `extra` marks differences confined to Q alone.
`single_C12` lists [single files](../T76/interventions-files.tsv)
reproducing a C12 difference. In `single_other` joined letters shared
a third value. Commas separate distinct values. Unlisted singles agreed
with R. A dash means none.

## Overlaps within the groups

These [effects](../T76/interventions-effects.tsv) apply to the tested
combinations. [Object links](../T76/identity-objects.tsv) use decimal IDs
at tick 50 in T76.

* **D and EF.** D affected the chain below UEL0401 and unit 131.
  EF affected the chain below UES0401. E and F separately gave third
  values on all 203 EF rows. They differed from each other on 102 live
  rows despite equal check 50. No isolated D plus EF pass was recorded.
* **P and Q.** P covered entities 116 and 117. Q overlapped 94 / 26 of
  those rows. Both gave distinct third values on 14–56. Q also disturbed
  entity 108 and unit lane 116 on 14–47, adding 68 differences. PQ spared
  both. At 50, 116 reported parent 108, UEL0301_ENGINEER, and 117 reported 116.
* **B, C, M and N.** B covered the object launched by 112 and the 44 / 24
  rows shared with N on XEA0002 unit 118 and its launched object. Unit 118
  reported XEB2402 as parent. C alone matched R. Adding C to B or BN
  changed only `e 50000011` on 56–71, beyond check 50. BCN reached C12
  there. M alone matched R and left N and BCN unchanged when added.
  The [runs](../T76/interventions-runs.tsv) also show O alone matched R.
* **H through L.** I and K separately reproduced C12 on disjoint sets
  of 62 / 13 and 124 / 26 rows. H overlapped exactly the union of J and L,
  all within those sets. IJ and KL gave 23 / 13 and 54 / 26 third values.
  HIK gave third values on their union. HIJ recovered I's set and HKL
  recovered K's, each leaving H's effect on the opposite side. HIJKL
  reproduced C12 throughout. A combined IK trial remains unmeasured.
* **A.** Four objects reported launcher 81. [T83](../T83/README.md)
  covers this case separately.

## Proposed T88 comparison

No new playback was run.

1. Follow the [T85 ordinary protocol](../T85/README.md) on final1.
   Reconfirm sim-32 against N1. Retain the existing R1 records. Change
   only D over sim-32, then only EF over sim-32, then DEF over sim-32.
2. In each selected **project clip** keep the version, path, sole actor
   label, root header, [frame count and exact duration](../../animation-timing.tsv).
   D has 432 frames, E 91 and F 93. Write the mathematical identity at
   every track sample with the [project encoder](../../../forms/README.md#clip).
   [T15](../T15/model-queries.tsv) confirms UEL0401 at slot 0 and
   [T06](../T06/model-queries.tsv) confirms UES0401 there. T06 also saw
   ExternalFactoryPoint queries on both actors. This holds the binding
   fixed. An identity write can override another controller. It provides
   no evidence of a reference transform or controller order.
3. Verify candidate identities, actual reads, registration order, faults,
   both reports and all five files to their ends. Require unchanged key
   order. Count restorations, lost matches, unchanged differences and
   third values **against R and sim-32** on each group and its complement.
   Compare joint and single results row by row. If EF changes anything,
   split E and F over the same baseline. Repeat any gain. Reject regressions,
   new faults, truncated streams and changes outside the targeted groups.
4. A static diagnostic cannot qualify a production animation. Require
   an independent active design, intact gameplay controllers, visible
   behavior and repeat checks across all four fields before considering
   adoption. Stop if progress would require private motion, reconstruction
   or fitting to digests. Follow the [evidence boundary](../../rights.md).

Run `node --test attribution.test.mjs` here to check the public evidence.
This analysis establishes no complete game, peer or service result.
