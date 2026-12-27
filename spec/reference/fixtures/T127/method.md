# T127. Can the AI roster predict a build location fault?

On six-seat Ferryman Steps, [T126](../T126/method.md) found a
`GetBuildLocation` arithmetic fault with the observed settings and with
all defaults. None of 42 single-option changes reversed that result.
The earlier [A25 game](../T111/fresh-warnings.tsv) had no reported
AI fault. Test the ordered roster, seed and field separately. A fault
count cannot identify an army.

## Setup and controls

Use T126's production sim-34, ordinary FAF 3840 server and reader,
seed as given below, focus −1, speed 10, default lead and all 33
[T01 defaults](../T01/settings.json). Require no header exception.
Use six nonhuman seats in numeric declared order. Army i is Testi
with both colors and start i. Odd seats have team 2 and even seats
team 3. Each run starts from zero and stops at 233. Make the same
role and evidence checks as T126 including provider, authority, actual
case order, warnings, AI choices, result, all 234 states, all five
checks and reports, reporter, prior advances and the entire reader
suffix. Require identical live histories and computed checks within
a server and reader pair. Hold process, history, report, diagnostic
and prediction verdicts separately.

| Source | Factions 1 to 6 | AI personalities 1 to 6 | Seed |
| --- | --- | --- | ---: |
| E, [T111 A25](../T111/fresh.tsv) | 1 3 2 4 1 3 | rushcheat easy easy easy easy easy | 4165 |
| D, [T126 defaults](../T126/method.md) | 3 4 1 2 3 4 | random adaptivecheat rushcheat turtlecheat techcheat randomcheat | 9821 |

Verify E against the published A25 match, recording and complete live
[stream hashes](../T111/streams.tsv). For D use the following SHA-256
values at cap 233. Reopen the existing files without editing them.

| D file | SHA-256 |
| --- | --- |
| Match | `ed5d58f9d016d09301a70101d3fbe29f76b9f29e55d765b866eaea6b906a65d2` |
| Live states | `a40b171f19aa863553cfb77cace8de4a74500f9b6823624c5dd21df6b753a998` |
| Computed checks | `f0140e574c265d3ca6a4838e878ddcb804f60eee5d941ffb0f7f4b9c796160dc` |

## Factor the six seats

For a decimal mask from 0 through 63, take the D personality at seat
i exactly when bit i−1 is set. Otherwise take E. Keep the faction
vector independent of the mask. Record requested personality and
reported archetype separately. Random choices may change between
requests even at the same seed.

1. Use A25. Run four blocks in this order, with the first letter
   choosing factions and the second the seed. Use EE, DD, DE, ED.
   For EE start with mask 0, for DD start with mask 63. Run those
   two controls first. Require exact historical match bytes and
   equality with the first 234 states and five checks of each
   historical server. E must have zero target faults and D two.
   For D also require the same selected archetypes, four build
   warnings and the two faults at the reader. Stop before comparing
   any other arm on a control failure.
2. In each block use every remaining mask once in increasing order.
   Count the 192 edges that differ by one personality. Orient them
   from E to D. Count gains, losses and unchanged target presence
   by seat. Compare target counts, build warnings, ordered archetype
   changes and first and last live state and check differences.
   Compare like masks with one changed faction vector or seed as well.
3. In each block list every inclusion-minimal mask with a live target
   fault. A mask is minimal if it has a fault and no proper submask
   has one. A seat is necessary on a block only when the fault occurs
   at least once and never when that bit is clear. Call a bit sufficient
   only if every mask containing it has the fault. Do not discard a
   zero mask with faults. Distinguish presence from counts and a
   requested label from the actual army that encountered the error.
4. Hold out two additional [six-seat fields](../../../atlas/catalog.tsv),
   A07 then A48. Use the DD block. Run mask 0, then 63, then single
   bits in seat order and finally all bits except one in seat order.
   Compare all 14 masks per field to DD on A25. A07 has a dry surface
   and A48 has water. Both differ in other ways as well. Neither
   comparison can establish a water cause.

## Predictions before comparison

Predict that replacing the easy AI in seat 6 with `randomcheat`
is sufficient and necessary for the fault on A25. It selected
`RushMainBalanced` in D. Predict that no other single flip changes
fault presence and that seed and faction do not change the mask
classification. The hypothesis concerns the requested personality.
The alternative that a particular field is required predicts no
transfer of positive cases to the other fields. Score the seat-6 rule
on the two held fields and score transfer separately against A25 DD.
Score each rule on both roles. Do not infer timing from log adjacency.

Before launching, seal the 284 ordered descriptions, match identities
and runner. Use unique paths and at most two workers. Preserve failed
attempts. Require a fresh independent reconstruction from the two
rosters, the mask rule and the trial records, including rejection of
wrong bit order, changed factions, inappropriate defaults, peer or
recording swaps, omitted faults, warnings counted as faults, an extra
or partial report and a missing or repeated mask. Stop for input drift.
Retain inconclusive comparisons and uncovered edges. These bounded
measurements cannot establish a full game outcome, the behavior of an
unobserved combination or compatibility with other providers.
