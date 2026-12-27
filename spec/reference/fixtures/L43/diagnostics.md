# L43. Report the first measured disagreement

The [second comparison](partial.md) under the private seal
`508d38592231f966d2548d6e4429e33df375fd374419ca2b6a3e36a5400502d8`
gave the expected process verdicts in order, 0, 0, 0, 2 and 1.
The A29 results still included an unsupported claim. The later
states at 49,428 and 49,429 have no overlap with the later states
at 36,032 and 36,033. The program compared the lists and called
the samples different. The unequal ends are observable. The later
values have no common beat.

Two independent synthetic checks also exposed gaps. A changed
payload at 50 on a stopped file gave exit 2 without identifying
that beat on the console. Additional native error lines could
coexist with a successful verdict. No such injected line was
required to obtain the real results.

## Third qualification

Keep both earlier series closed. Use the [original method](method.md)
and [stopped control](partial.md), new outputs and a new seal.
Keep all five predictions and require identical status, timing
positions, history values, outcomes, reports and observed errors
against the second series. Exclude wall times and per-run paths.
Keep an independent recount on both. Record changes to the tool
separately from changes to the observations.

* Compare later samples at common beats only. A shared unequal
  value means different, even with a missing row elsewhere.
  Equal requires complete lanes on identical boundaries. Otherwise
  give unknown. A29 still has exit 2 on the measured differences.
* Give the earliest affected report beat for each reader when
  available. Include payload differences, invalid delivery,
  disorder, surplus and gaps. Keep unchecked reports and bounded
  gaps separate from proved errors. A report can differ from a
  computed check even when the two computed histories agree.
  A zero beat must remain visible.
* Reject prefixed crash, timeout, error and related failure
  diagnostics on either stream. Refuse positive error, desync
  and mismatch counts outside the validated native summary and
  verdict. Allow clean zero counters. Require exact order and
  content for the recorded desync lines. A contradictory native
  control line on standard error remains invalid. Keep any
  independently established discrepancy and diagnostic together.

Add synthetic tests for disjoint and overlapping later states,
one changed stopped payload, the same change at zero, both
diagnostic streams, positive and zero counters, and a genuine
positive native verdict with its counted warnings. A clean pair
with an added hard error can never give exit 0.
