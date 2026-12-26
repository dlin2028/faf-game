# UAL0001 in the 54 T02 starts

Use the [T20](../../T20/README.md) comparison procedure with the
original T02 recordings, unfocused state, army 1 views and ordered
entries. Match the 76 live beats and checks at 0 and 50. The private
test includes the reference map on both sides. None of the packaged
Atlas fields enter this comparison.

Overlay only the generated UAL0001 level-zero model at its normal
virtual path. Confirm a positive read from that mount, a separate read
of the requested scenario and all 5,334 registered positions. For
`isolated` retain the reference inputs for everything else. For
`full` put the generated model ahead of the corresponding complete
candidate. [Reflection](../../../../changes/2026-12-26-ual0001.md)
uses sim-7. [Reach](../../../../changes/2026-12-26-ual0001-reach.md)
uses sim-8. The last three columns give the [T25](../../T25/README.md)
result for that complete candidate without this experiment.

| Model | Remaining inputs | Equal timing | Equal states throughout | Changed beats | Both checks equal |
| --- | --- | ---: | ---: | ---: | ---: |
| Reflection | Reference | 52 | 52 | 27 | 54 |
| Reflection | sim-7 | 52 | 18 | 512 | 54 |
| Reach | Reference | 54 | 54 | 0 | 54 |
| Reach | sim-8 | 54 | 19 | 487 | 54 |

Count ordered creation triplets (beat, lane, ID) on beats 50 through
75 for army 1 units and projectiles. Record the first of each type,
total and exact sequence comparison. A dash denotes no event in the
window or no difference in the indicated channel. SCMP_007 has no
such creation and the other 53 have two each. The reflected design
fixed the eleven [previous differences](../../T20/timing.tsv).
It started one beat early on SCMP_039 and X1MP_011. The revised
reach preserves the earlier fixes and restores both regressions.

The comparisons used the entire prefix. A single differing beat makes
the start fail the state criterion. Entry changes can include many
subsequent states of previously created entities. These numbers do
not establish identical complete matches or matching map layouts.
