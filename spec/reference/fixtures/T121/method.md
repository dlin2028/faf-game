# T121. Do ten failed effect requests resolve at creation?

The [plan](plan.tsv) predicts ten sim-34 misses and ten reference hits
on the four [T06 recordings](../T06/runs.tsv). Every new slot and
transform is unknown. Run sim-34 independently.
Only a separately authorized assessor may run the reference arm later.

## Reconstruct the requests

1. Rebuild [sources](sources.tsv) in file order from the four sim-34
   [A29 errors](../T110/a29-errors.tsv), then the eight sim-34
   [autonomous errors](../T113/selector-errors.tsv). Match A29 by
   edition and `query`, T113 by trial and `ordinal`. Both are one-based
   playback call numbers. Keep A29 warning positions and callers separate
   from [writer lines and preceding samples](../T113/writer-faults.tsv).
   None dates a playback call. A dash means inapplicable.
2. Require the exact unit, active model, API, argument, rule, type and
   case-sensitive name for every error. Resolve the model through the
   unique [actor](../T06/actors.tsv), [registration](../T02/registry.tsv)
   and [bound](../../model-limits.tsv). Check the A29 read counts and
   [T113 model reads](../T113/model-reads.tsv). Match every T113
   [seed](../T113/runs.tsv). The URS0201 writer fault
   follows the target's [water entry](../T113/target-layers.tsv).
   Preserve both [death seeds](../T113/death.tsv) for the left leg and
   its A29 occurrence. Those three calls give one probe. Exclude induced
   calls, [reversal warnings](../T110/a29-reversal-errors.tsv) and
   [T116 repeats and exchanges](../T116/findings.md) from the count.
3. Join each source's `probe` to plan `order`. Require exactly ten unique
   model and string pairs. Search hits and misses in all 42 direct
   `*model-queries.tsv` files in T01 through T120, including
   [T104](../T104/a29-model-queries.tsv). Require no earlier pair.
   [T16](../T16/model-queries.tsv) has similar calls on UAS0203 and
   URA0107. Their results cannot supply a slot here.

## Freeze and run each arm

Seal the tables and both script variants before any result. Freeze
each arm's commands and input identities before its first pass.
Use [T110 isolation](../T110/method.md#admit-the-inputs)
and check full file lengths and SHA-256 before and after each pass.
Use the production sim-34 manifest, ordinary reader, observer and sidecar
in [T110](../T110/a29-inputs.tsv). For the reference arm alone replace
the provider with the assessor's pinned read-only [reference mounts](../../dependencies.md#resolution-rules).
Keep the [T06 field](../T85/ordinary-inputs.tsv) at `/maps/creationlab`
first, then the nine ordered packages and the selected provider.
Keep only `/schook` before engine hooks and no protocols.
Use FAF 3840, mask `0x1F`, focus -1, one sandbox army, seed 9821 and
no player orders. Use fresh local profiles. Keep all outputs outside
the inputs. Use no network, hybrids, fallbacks or substitute recordings.

Run [passes](passes.tsv) serially. For each field use two ordinary
readings, an observer baseline and a probe on the same observer.
Use the [reader switches](../T113/controls.md) with army-zero views
and ordered entries throughout. Set `SCFA_QUERY_TSV` only on the two
observer passes. Use the original field script until the last pass.
Verify each pass before proceeding. Hold final1 until final3 controls
allow continued diagnostics in that arm. Preserve every attempt.

For the probe script change only [register](../T06/build-inputs.mjs)
immediately before `sample(key,u)`. At tick 5 use the current actor
list length as `seq`, with the commander at zero. Match field, sequence,
key and actual unit ID. Call `u:IsValidBone(selector)` once per applicable
plan row in order. Log field, tick, sequence, unit, plan order, exact
selector and Boolean. Use identical probe scripts across arms. Add no
other queries. Require a unique matching spawn and status, and one
native row per event in order with the planned model and probe fields.

## Detect interference

* Compare every pass to its [T85 control](../T85/ordinary-readers.tsv),
  series 81 for sim-34 and 01 for reference. Use [T80 profiles](../T80/streams.tsv)
  and [F2](../T85/ordinary-streams.tsv). Require all 5,334 registrations in
  order, states at 0 through 60 and every later state, and computed checks
  at 0 and 50. Match non-probe script events within each field and arm.
  Check ordered notices against [sim-32](../T85/lookup-readers.tsv) or
  [reference](../T79/short-readers.tsv). Retain the startup fault.
  Expect no natural end or crash. Verify command bytes through EOF.
  Check [report digests and delivery](../T79/short-reports.tsv) separately.
  Expect mismatch and exit 1 on sim-34 final1 and final2. Final3 lacks
  the report at 50 despite an unequal computed check. Final4 matches.
* Compare the five complete streams within each field and arm, including
  the ordinary repeat. Apply [T114](../T114/method.md)
  to packet counts, lane sizes, keys, entries and order. The schedule gives
  historical lengths. Require all historical rows, including shutdown.
  Extra views fail full equality. Continue diagnostics only if every extra
  packet and all its entries repeat the last historical payload after
  excluding only the leading beat. Record unmatched beats and entry
  counts. Never trim a stream. The [extra numeric calls](../T116/unmatched-queries.tsv)
  on a different recording cannot excuse any extra state or query here.
* Require direct reads of target and [control](controls.tsv) models on
  each pass. The targets come from sim-34 or reference `units.scd`.
  All four `Floatation` models come from [units.nx2](../T06/access.tsv).
  Record operations separately from metadata. On both observers require
  every listed natural call and result. For `baseline` counts require
  at least one and preserve the measured multiplicity. Enforce the
  [known counts](../T104/observed-controls.tsv), including both UEB0101
  misses. UAS0304 has an [emitter control](../T06/model-queries.tsv).
* Require no planned validity call on the baseline. Compare all native
  fields in order after excluding exactly the identified probe rows
  from a comparison copy. Require the complete baseline without any
  other change. Preserve all raw rows, first differences and totals.
  Stop the affected case on drift, ambiguity, failed controls or
  incomplete evidence. Continue independent fields.

## Score the observations

A true Boolean requires a native hit at an integer in `[0,bound)`.
False requires a miss with no index. Reject inconsistent pairs, errors,
sentinels and collisions with other measured names on the same model
and provider. Keep conflicting evidence. A qualified contrary result
rejects the prediction. Never change the schedule to recover it.

Seal the sim-34 observations separately. Leave an unopened reference
arm and comparison untested. For a later comparison, assign opaque
labels and seal the mapping. Withhold provider identities, origins,
pass numbers and earlier results. Have an independent reviewer reconstruct
each observation from native rows and script events before disclosure.
Verify the mapping and review receipts. Reject a swapped actor, missing
duplicate, wrong method, changed Boolean, index equal to the bound or
altered terminal entry. Compare the two arms by field and role after
disclosure. Report [live differences](../T85/ordinary-coverage.tsv),
shutdown and extra views separately.

Only a sim-34 miss paired with a reference hit confirms the predicted
creation gap. Preserve shared misses. Compare indices on two hits.
Record a sim-34-only hit as the reverse difference. Apply the
[decision rule](../../../FAF3840.md#decision-rule) per obligation.
Keep raw evidence private. Release only [screened facts](../../rights.md).
No result changes an admission or identifies a pose, a later caller's
behavior or a match outcome. Any new binding needs its own design,
fixed playback and fresh consumer tests.
