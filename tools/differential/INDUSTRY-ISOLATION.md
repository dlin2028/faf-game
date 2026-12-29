# T378 · Isolate the first T376 failure

The sim-93 T376 flat-1 and held ordinary trials both first differ at
completed state 5 on an update of neutral entity 5ff00000. The first
unequal sampled position in flat-1 is UEB0304 root X. Neither observation
identifies the driving unit. Test all four sources separately.

Generate `node tools/differential/main.mjs plan --family industrySingle --out CASES`.
Run the [ordinary reviewer and candidate procedure](README.md) on the
eight jobs. Keep the T376 map, match settings, seed, grants, initial
position and actor-specific orders, using one source per pair. Give the
remaining site local index 1 without changing its world coordinates.
Stop at 100 with final census at 98 and end marker at 99. Keep the
script tick separate from the completed state. Product completion is
outside this short window. Verify positive progress and order effects.

| Source | X | Product | Orders at 12, 30, 45 and 76 |
| --- | ---: | --- | --- |
| UEB0304 | 52 | UEL0301 | Produce |
| URB0304 | 100 | URL0301 | Produce, pause, resume |
| UAB1103 | 148 | UAB1202 | Upgrade, pause, resume |
| UAB3101 | 196 | UAB3201 | Upgrade, pause, clear, retry |

Require ordinary/probe neutrality and compare each isolated job against
its own reference. Entity IDs and random sequences can change when
removing other sources. Record first unequal state and entry lane,
entity and field, actual attachment samples and activation separately.
A root sample or a repeated entity number alone cannot establish cause.

For each confirmed failure, restore the batch's original horizon in a
fresh pair with `node tools/differential/main.mjs plan --feedback REPORT --reduce JOB --actor SOURCE --out LONG_CASES`.
Use a T376 job or its T378 short control from the same batch, with
SOURCE the lowercase source ID. Recheck the original job definition
and script hash against the current recipe before selecting a site.
The two routes generate identical isolated long jobs. For flat-1
retain cap 1400. Verify completion, release or replacement, interruption,
all reports and live states. Classify a missing product independently.
Preserve T376 job definitions and test that short controls and restored
jobs retain input order and position with all other sites removed.
