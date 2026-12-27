# T103 · Does the check follow removal 12?

[T91](../T91/timing.md) and [T97](../T97/findings.md) sampled
removals 11 and 10 at 250. [T99](../T99/findings.md) sampled
removal 11 at 300. Only the removal recording differed at 300
in T99's removal and payment comparison. Freeze this [plan](plan.json)
before any new observation. Leave earlier protocols and recordings
closed. Use their published aggregates only.

## Move the order three ticks earlier than q183

Use the [T99 controls](../T99/method.md) and [T97 inputs](../T97/plan.json).
Keep FAF 3840, scfa-re, sim-32 and the authored Relay Plain field.
Reproduce both T91 scripts by digest. Replace only their two tick
133 comparisons with 180. Only the observation flag may differ.
Make one new clean reference recording. Read the same untouched bytes
clean then observed for reference, empty and child in that order.
Keep the reference group throughout. Verify identities, isolated
profiles, ordered mounts and actual reads of the group and all three
child models against the plan for each arm.

Keep the warp at 10, creation at 92 and split at 113. Require parent
deletion, 14 distinct creations, the T08 order marker and inventory
counts 4, 4 and 6. Queue 14 ordinary reclaim requests in ascending
public ID order at 180. Predict movement at 181 and work at 265.
For j from 0 through 13, predict erasure, one inventory loss and an
offer decrease at 267 + 3j. Both credits rise at 268 + 3j only.
Require the T97 final credits and stores and no remaining children.
At 250 expect movement before work. At 300 expect removal 12,
with payment at 301. At 350 expect completion.

Compare each child reader to the clean reference at all eight beats.
A rule limited to removals 10 and 11 predicts eight equal checks.
If so, reject general transfer and stop. A rule covering every
sampled removal predicts only 300 unequal. Only that outcome in
both admitted readers permits the held comparison below.

## Test one fixed partition on the same recording

Use the [T91 read order](../T91/timing.md). Replace only the first
distinct T08 child model in `first` and only the other two in `rest`.
Run both clean and observed for each. Fix both arms before opening
either. Do not select a model by the observed removal.

Require stable army 0 prop IDs across lanes. Check all readers for
the same 14 unique births at 113, one `e2` update per birth there
and one later `x2` erasure per birth. Exclude the parent. Check both directions,
order and lifetimes without gaps, duplicates or ID reuse. Do not
equate public IDs with entry IDs or infer type from the marker.
Neither ordinal nor published counts can supply this join.

For each arm collect the IDs whose `e2` digest differs from the clean
reference at 113. Predict disjoint sets of 4 and 10 covering exactly
the 14 changed IDs in `child`. Require identical sets within each arm.
Withhold check values, notices and exit status for the first clean
partial reader. Use only its entries at 113 and the admitted child
set to predict the other set by subtraction. Seal both predicted
sets and which contains the reference ID erased at 300 before
opening the withheld results. Verify that first reader before
starting another. Every later reader must reproduce its predicted
set directly. The table lists **all**
unequal checks against the clean reference in each reader.

| Prediction | First | Rest |
| --- | --- | --- |
| Key rule if the erased ID belongs to first | 300 | None |
| Key rule if the erased ID belongs to rest | None | 300 |
| Any substitution suffices | 300 | 300 |
| All three substitutions are necessary | None | None |

The opposite single mismatch rejects all three rules. A correct
key prediction still fits a fixed effect of that subset. This one
removal cannot prove a mechanism. If the entry stream lacks stable
common IDs, stop. A separate test of the same partition with all
other controls can still distinguish any substitution from all
three required. Key attribution needs a validated lifetime ID.

## Admit and challenge each comparison

* Apply [T91's second boundary](../T91/boundary.md) to all 15 reader
  pairs, 45 if released. Include shared tails. Count unilateral packets
  and entries after both state streams by side and first beat. Check all T99
  source, advance, report, registration, warning and exit controls.
  Keep report positions separate from check beats. Require 361 live
  states through forced stop 360 and advances plus three reader states.
  Require live agreement with clean reference, exact empty and observer
  controls, and equal orders, actions, inventories, offers, credits,
  stores and lifetimes across all 351 samples per observed arm.
* Against controls expect unequal state and army 0 view only at 113
  for each substitution. Only zero-based view field 9 and the stated
  `e2` digests may differ. Require equal ordered keys, army digests
  and other entries at focus -1. Recompute checks separately. Require
  exit 0 with no mismatch or exit 1 with the one matching notice.
* Independently reconstruct erasures, inventory losses, offer drops
  and each credit series shifted back one tick. Match both ways.
  Rebuild the key sets and prediction without notices. Challenge the
  audit by swapping the 300 erasure ID with one from the other subset
  in one reader. Also try a missing sample, a changed shared tail
  and a distinct report position used as a beat.
  Require rejection of each.

Stop at the first failed control, unexpected observation, input drift
or new fault. Retain the first deviation privately. Failed admission
yields no result for that stage. Mark unopened arms untested. Do not
change inputs or add timings. Keep original data read-only and private.
Never reconstruct original arrangements.
Publish screened aggregates only. This forced local control establishes
no geometry, correction, natural finish, standalone, peer, replay
exchange or service result.
