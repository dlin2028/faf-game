# T104 · Test seven A29 names at creation

This is a plan for a local FAF 3840 assessor. [T100](../T100/method.md)
identifies nine sim-32 errors across seven model, call and name combinations.
Do they predict names that only the reference resolves at creation?
The [plan](plan.tsv) predicts seven reference hits and seven sim-32 misses.
The slots are unknown. A shared miss predicts an absent name on both
providers. A sim-32 hit instead points to a difference between creation
and the later call. These tests cannot separate caller effects from
changes in the active model.

## Freeze the two fields

Before any query, reconcile every group, caller, count and exact input
with the admitted T100 requests. The error order is 1, 1, 2, 2, 3, 4, 5, 6, 7.
Require one [T06 registration](../T06/actors.tsv) per model and no earlier
measurement of that exact model and string. Check misses too. A result
on URA0107 cannot supply a slot on URA0104.

Freeze both scripts, predictions and [pass order](passes.tsv) before
opening results. Start with final3. Keep final1 and all four XEA0306
results blind until the first three pairs meet the prediction. Run
each field once per provider and role, serially, in separate private
profiles. Check the plain pass before the observed pass.

1. Follow [T79](../T79/short.md) with the [plain and observed tools](../T85/lookup-tools.tsv),
   [T06 recordings](../T06/runs.tsv), seed 9821 and focus -1. Pin the
   [field and sim-32 inputs](../T85/ordinary-inputs.tsv), nine FAF packages,
   script variants, recording, reader and ordered mounts. Recheck identities
   before and after playback. Only the authorized reference arm uses
   original data read-only.
2. In the observed copy of [register](../T06/build-inputs.mjs), before
   `sample(key,u)`, call `u:IsValidBone(selector)` once per plan row in
   order. Use the same script on both providers. Log field, sequence,
   unit, row and Boolean. Require exactly one matching native
   `cfunc_EntityIsValidBoneL` call on argument 2 under `test` with
   the exact string. The original `extended` calls stay in T100.
   Repeated errors add no probes. Plain runs have no selector capture.
3. Require positive reads from the intended provider and unique model
   attribution on both roles. On each observer check the
   [existing calls](controls.tsv) from [T06](../T06/model-queries.tsv)
   without adding probes. Require at least one observation per control
   and agreement on every occurrence. The two `Floatation` misses
   distinguish a negative result from a missing call.
4. Within each provider match all 5,334 ordered registrations, 61 live
   states, every later state, checks at 0 and 50, ordered warnings,
   mismatches and exit against [reference](../T79/short-readers.tsv)
   or [sim-32](../T85/lookup-readers.tsv). Use [T80 profiles](../T80/streams.tsv)
   only for the matching state and check streams. Record access totals,
   call totals and first differences separately. Compare providers
   independently. Both fields differ at check 50. Only final1 stores
   that [report](../T79/short-reports.tsv), after 64 advances. Both store
   source 0 at beat 0 before any advance. Final3 exit 0 leaves check 50
   unequal.

## Decide once

For each provider require either true and a native hit at an integer
in `[0, bound)`, or false and a miss with no index. Verify
[slot bounds](../../model-limits.tsv) and reject collisions with prior
or simultaneous names on that model. Preserve conflicting observations.

| Reference | Sim-32 | Conclusion |
| --- | --- | --- |
| hit | miss | Confirm a missing creation lookup. Record only the measured slot. |
| miss | miss | Preserve a shared negative. |
| hit | hit | Both resolve. Compare slots and leave the later error open. |
| miss | hit | The difference runs opposite to the prediction. |

Stop on changed inputs, failed controls or incomplete or ambiguous evidence.
Mark affected pairs unresolved and unopened cases untested. After a valid
field, keep all its results. Any counterexample rejects the joint prediction.
Stop before another field. Never change names, order, slots or cases to
rescue it.

Have a second assessor reconstruct each result from provider-blinded
native rows and script events before revealing the provider key.
Reject a swapped model, dropped miss or index equal to the bound.
Keep raw evidence private. Hand off only [screened lookup facts](../../rights.md).
Any authored binding needs a separate specification and tests of the
actual consumer on an unchanged recording and a fresh game. This probe
cannot establish combat behavior, simulation agreement or lobby access.
