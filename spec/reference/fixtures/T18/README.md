# T18 · Recheck on fixed terrain after T16 and the first UEF revision

Use [the T10 method](../T10/README.md) and
[its field control](../../../changes/2026-12-24-map-control.md) with the
sim-5 manifest `edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503`.
The 285 [recordings and measurements](control.tsv) retain the T10 identities,
scenarios and order. Require a positive map read and an identical ordered
blueprint registry for each recording before evaluating state agreement.
Both prerequisites held for all 285.

The assessor mounted the **same terrain** on both sides of each test.
The installed maps used by these comparisons stay in the reference lab.
T07 uses Relay Plain with no such mount. Compare the separate
[Atlas trials](../../../atlas/trials/sim-5-initial/README.md) for
results with the independent landscapes substituted as well.

| Recordings | Cases | Every scheduled check | Every state | Both |
| --- | ---: | ---: | ---: | ---: |
| T02 stock starts through 75 | 54 | 41 | 12 | 12 |
| T04 parameters and opponents | 229 | 212 | 212 | 212 |
| T03 long stock game | 1 | 0 | 0 | 0 |
| T07 long game on Relay Plain | 1 | 0 | 0 | 0 |

Three T04 opponent cases improved from the first differing state at
beat 62 and check at 100 to agreement over the tested interval. They
are `adaptivecheat`, `randomcheat` and `rush`. Fourteen remaining T04
recordings first disagree at beat 1, three at 62. T02 first state
differences fall on beats 0, 1, 31, 52, 55, 57 and 62, with 1, 16, 10, 2,
4, 7 and 2 cases respectively. The first-difference beats in T02 have
not improved since T10. A check at 50 cannot cover later divergence.

T03 produced an end at beat 5,747 instead of 10,815. The first state
difference was at 1 and the first differing scheduled check at 50. Only
5,750 replay packets arrived, leaving 5,066 reference states and 102
reference checks uncovered. In T07, beat 62 was the first differing
state and 100 the first differing check. The reference ended at 6,427.
The replacement reader exhausted the recording after 6,445 packets
without that result. Both long comparisons fail.
