# T94 · A shallow flooded pad changed the initial state

On this independent FAF 3840 field, a surface touching 49 vertices
matched dry ground. Raising it by 1/128 of a world unit changed state
0 and the navigation counters. Moving the flooded pad changed both
again. The [held prediction](README.md#predictions-frozen-before-measurement)
that RW would retain DW's exact initial state failed. Stop here.

## Depth and location

Both state and navigation scored `01111` against D in E, S, H, J, DW
order. Contact alone and all three proposed later onsets fail on this
grid. The positive-depth prediction survived the sampled levels. The
onset within the first 1/128 remains unresolved.

Each row groups arms that agreed on state 0 and all 25
[navigation counters](results-navigation.tsv). The Land values count
labels, neighbors, pathable leaves, subdivisions and unpathable leaves.

| Arms | Land counters | Interpretation |
| --- | --- | --- |
| D, L0, S0, L, E, RD | 1 / 1860 / 256 / 0 / 0 | Disabled, below ground or touching |
| S, H | 1 / 2064 / 276 / 8 / 4 | 49 wet vertices |
| DW, P, J | 1 / 2816 / 336 / 40 / 40 | 81 wet vertices at A |
| RW | 1 / 2740 / 327 / 37 / 40 | 81 wet vertices at R |

L0, S0 and L reproduced D. P reproduced DW. J and DW agreed
despite 40 more vertices at equality in DW. RD matched D and RW
differed from RD only at state 0 among live streams. RW differed
from DW on both endpoints. The navigation prediction transferred,
but depth and [corner counts](results-geometry.tsv) alone failed
to predict the exact state. Translation also changes position
relative to other features. These results cannot isolate grid
alignment or show that navigation caused the state change.

Of [66 pairs](results-pairs.tsv), 47 differed on both endpoints.
No pair disagreed on just one. Every [live difference](results-first.tsv)
began and ended at state 0. States 1 through 75, scheduled checks
0 and 50, and all army 0 packets, lanes, widths, entry keys and
values agreed. The two extra pair rows compare D and DW with their
respective T92 controls. Both reproduced all live streams and counters.

## Verification and limits

Twelve [inputs](results-inputs.tsv) produced nine distinct
[recording identities](results-runs.tsv). E and S, L and H, and P and
L0 each had identical recording bytes within the pair despite different
initial states. Each reader used its own mount. Each server and reader
retained seven warnings, including the known pre-start
`GetPreference` fault.

[Live coverage](results-coverage.tsv) includes 912 states, 24 checks,
912 packets and 3,444 entries. The separate reader tails contain
115 states, 139 packets and 715 entries. J had 96 Advances. Its
[packet widths](results-tail.tsv) changed at 96, with 10, 14 and
11 entries at 96 through 98. Its file trace ended with 79 additional
operations, 75 distinct, under the allowed mounts. The trace has
no beat stamps. The access timing and cause remain unknown.

Run `node --test` in this folder to rebuild the inputs and check
the tables against the protocol and T92. The [private comparison](run.md)
also checked the retained recordings, logs, role identities, mount
order, file traces and all rows. A counterexample to the observed partition would
be equal navigation tuples with different initial states or vice versa.
The held miss ends this study. These capped local runs on sim-32
establish no ordinary map, standalone, peer, service, replay exchange
or natural outcome claim.
