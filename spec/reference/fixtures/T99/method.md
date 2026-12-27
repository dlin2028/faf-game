# T99 · Does the changed check move to beat 300?

In [T91](../T91/timing.md), removal 11 coincided with the only
unequal child-only check at 250. [T97](../T97/findings.md) repeated
that result with removal 10. Payment and idle controls agreed at 250.
Move the T91 order exactly 50 ticks later. Keep the split at 113.
Freeze the [schedule and predictions](plan.json) before measurement.
Use earlier rows only as published aggregates. Leave their recordings closed.

## Test the predictions

Compare the child arm with its own clean reference. Each cell lists
**all** predicted unequal checks. Require equality everywhere else
at beats 0, 50, 100, 150, 200, 250, 300 and 350.

| Rule | q183, removal 11 at 300 | q182, payment 11 at 300 |
| --- | --- | --- |
| A sampled removal changes the check | 300 | None |
| Only a removal at 250 changes the check | None | None |
| At 300 any tick from first work through final payment counts | 300 | 300 |
| Fixed 250, already rejected by T97 | 250 | 250 |

The third rule keeps the observed removal condition at 250.
T97 already excludes a general payment rule and a rule covering
either event. Keep those predictions separate in the plan.
At 250 both new queues should be between first movement and work.

Run q183 first. Release q182 only if q183 passes every control and
both child readers differ on check 300 alone. Agreement on all eight
q183 checks rejects transfer. A lone mismatch at 250 contradicts the
removal condition. Record either result and stop. On q182 a difference
at 300 rejects removal alone. No other check difference fits the
surviving predictions. Stop on the first extra difference. Never
change an input or add a timing to rescue a prediction.

## Run the same queue

Apply the [T97 method](../T97/method.md) and [pinned inputs](../T97/plan.json)
with only the new request ticks and release rule. Use the authored
Relay Plain field, FAF 3840, pinned scfa-re tools and sim-32.
Reproduce both T91 scripts by digest. Replace only the two tick 133
comparisons in each. Preserve the observer flag as their sole difference.
Use one fresh clean reference recording per case. Read its untouched
bytes clean then sampled for reference, empty and child. Keep the
group fixed. Verify actual reads of all three child models, all
identities, ordered mounts and isolated profiles before admission.

At tick 113 require the T08 order marker, parent deletion and 14
distinct child creations. The marker alone cannot verify each type.
At request tick q issue 14 ordinary reclaim orders in ascending
public ID order. Predict first movement at q + 1 and work at q + 85.
For j = 0 through 13, predict one erasure, inventory loss and offer
decrease at q + 87 + 3j. Both cumulative resources must increase
exactly one tick later. Require no other payment, no children left
and the T97 final credits and stores at the reported precision.

## Admission and independent checks

* Verify every advance, source order, server report and actual report
  position. Separate positions from check beats. Require 361 live states
  through forced stop 360 and the recorded advance count plus three
  reader states. Verify registrations, notices, exits and the known
  initial preference fault. Require a single reported mismatch and
  exit 1 for one unequal check. Equal checks require no mismatch and exit 0.
* Require live agreement with the clean reference and full observer
  and empty agreement under the [T91 second boundary](../T91/boundary.md).
  Compare all six readers pairwise, including shared shutdown rows.
  Verify every army 0 view at focus -1 and each ordered lane, ID and
  digest. Count unilateral packets and entries past both state streams
  separately by side and first beat. Require exactly one unequal state
  and view at 113 with 14 changed `e2` updates for child versus control.
  Require identical keys, army digests and all other entries.
* Compare all 351 samples at ticks 10 through 360 across sampled arms
  per case. Require equal actions, inventories, offers, credits, stores,
  orders and child lifetimes. Across the two references compare ticks
  10 through 181 directly. Check q183's extra waiting tick at 182.
  Compare the same quantities at offsets 0 through 177 from each order.
  Birth stays at 113. Align erasures by child key and order offset.
  Check q182's unmatched tick 360 for renewed activity. Keep both ends.
* Independently derive ordered child erasures from `x2` entries and
  compare both ways with inventory losses, offer changes and each
  credit series shifted back one tick. Classify the phase at every
  scheduled beat from these lists. Recompute the unequal check list
  independently of report notices. Stop on any failed control, drift,
  missing sample, changed action, invalid schedule or new fault.
  Preserve the first deviation privately. Failed admission yields
  no timing result. Mark unopened cases untested.

The 41 ticks from first removal through final payment span at most
one scheduled check. The held payment therefore needs its own recording.
Even a match cannot distinguish removal from a rule limited to ordinals
10 and 11. A separate future test at q180 would sample removal 12
at 300 and retain check 350. It is outside this schedule.

Publish screened aggregates only. Keep original data read-only
in the private assessor environment. Never reconstruct original
arrangements. This forced local test cannot establish cause,
unsampled checks, geometry, standalone play, a natural finish,
peer compatibility, replay exchange or service access.
