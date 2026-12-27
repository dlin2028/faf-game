# T110. Verify sim-34 against fixed recordings

Use the [sim-34 design](../../../changes/2026-12-27-creation-bindings.md)
and the same recorded inputs as [T85](../T85/README.md) and
[T100](../T100/method.md). The historical T16 plain reader is
unavailable in this environment. This experiment uses the pinned
ordinary reader and a separate observer. Keep the historical
three-reader experiment open.

## Admit the inputs

* Verify both entire [sim-33](../../../paint/d11/edition.json)
  and [sim-34](../../../FAF3840.md#edition-under-test) production
  trees before and after use. Verify the same 191 external inputs
  and exactly the specified three changed models. Reject a log,
  link or additional mount in either pristine tree.
* Verify file lengths and SHA-256 before and after each run.
  Pin generated field files, ordered mounts, match or recording,
  executable, sidecar, profile and switches. Use the ordinary
  `4ebbb405` and observed `9aebfaa5` readers from
  [T85](../T85/lookup-tools.tsv) with the
  [pinned sidecar](../../../reproduction/pins.json).
  Check full digests. Never substitute the missing `91ffbd9e` reader.
* Use a fresh private directory per pass. Set home, local and roaming
  data, vault, preferences and temporary paths there. Disable sound,
  Steam, telemetry and bug reports. Discard inherited engine overrides.
  Use no network, optional mod or original installation. Set focus
  to minus one. Record the complete native process result, file access,
  state, computed checks, ordered registration, warnings and outcome.
* Parse registration ordinals at the first space and require the
  complete [ordered list](../T02/registry.tsv). Preserve spaces in
  identifiers. Classify operation types, counts and missing evidence
  separately. A file read cannot prove a caller ran. Retain failed
  attempts. Never edit a recording, truncate a trace or ignore an exit.

## Creation and placement

1. Authenticate the four `final` recordings in [T06](../T06/runs.tsv).
   Require the [four map files](../T85/ordinary-inputs.tsv), seed
   9821, one army, source zero and no player order. Mount the authored
   field at `/maps/creationlab`, then the nine packages and content
   at root. Use `/schook` and no protocols. Check the command bytes
   and [actual reports](../T85/lookup-reports.tsv). Final3 has no
   stored report at 50. Its computed check still counts.
2. For each of final1 through final4, run the ordinary reader twice
   on sim-33 and twice on sim-34 in that order. Capture army zero
   packets and individual entries. Within each edition require
   matching state, checks, registry, packet and ordered entry streams,
   native notifications and exits on repeat. Preserve shutdown after
   the inclusive live interval 0 through 60.
3. Use the [ordinary control receipts](../T85/ordinary-readers.tsv)
   for R series 01 and F series 81. Require all five control streams
   against their [original profiles](../T80/streams.tsv) or
   [additional profiles](../T85/ordinary-streams.tsv). Compare
   sim-33 against F, then sim-34 against sim-33. Preserve ordered
   keys and classify each value against R as equal, restored, lost,
   unchanged wrong or a third value. Record first difference and
   total per stream, separately for live and later rows. Predict
   the same [live differences](../T85/ordinary-coverage.tsv) and
   no changes between editions. Stop on an invalid parent or repeat.
   A reported mismatch on final1 or final2 is an expected failure
   against R, never a successful reference replay.
4. For final3 first and final1 held until final3 qualifies,
   repeat the [T104 probes](../T104/method.md) against sim-33 then
   sim-34. Use the original script with the ordinary reader, then
   the sealed probe script with the observer. Enable `SCFA_QUERY_TSV`
   only for selector capture. Require both to reproduce their own
   ordinary states, checks, registration, notices, report comparisons
   and exits. Record any process-specific startup warning separately.
   Require one matching actor event and one exact native observation
   per probe and all [five controls](../T104/controls.tsv), including
   both misses. Predict seven parent misses and seven candidate hits
   at the [observed slots](../T104/results.tsv).

## Outer Beacon

Authenticate the eight-seat [T86 A29 recording](../T86/outcome.tsv),
its [match](../T86/fresh.tsv), 49,440 advances and
[989 reports](../T100/reports.tsv). Use the installed init file with
no test map override. For sim-33 and then sim-34 run the ordinary
reader and inspect its results before the observer. Capture the
ordinary Sync frames and lane sizes. Check [T51 outcomes](../T51/README.md)
and every [army result](../T86/armies.tsv). Preserve computed and
delivered checks separately. Require the parent to reproduce the
[original reader](../T100/readers.tsv), end at 49,427 and two later
rows. For each edition require ordinary and observed states, checks,
registrations, exit and reports to agree. Keep full warning counts,
isolate the [profile startup warning](../T79/attribution.md) in
both experiments and compare every remaining category in order.
The [historical counts](../T100/notices.tsv) are 312 and 313.
An observer that changes the compared results cannot attribute a call.

Read every selector row in order. Count all operations and misses.
To identify a target call require model, blueprint, exact API,
argument 2, rule `extended`, type `string` and case-sensitive selector
from the [seven requests](../T100/requests.tsv). Match statuses to
the corresponding [error sequence](../T100/error-order.tsv) on the
parent. Preserve earlier [control calls](../T100/checks.tsv) and any
new methods, models or errors separately. Require positive reads
and unambiguous attribution. A query ordinal is neither a beat nor
a unique entity. Never report a call time from ordinal alone.

The inert-effect prediction is unchanged live history with the nine
errors removed. A candidate hit must return the T104 slot. Absence of
a request leaves it untested. Success may enable additional calls.
A changed state, computed check, stored comparison, end or outcome
rejects the corresponding equality even if the winner agrees. If
playback diverges, retain the first differing value and any unilateral
tail. An observer may explain the measured prefix only if it reproduces
the ordinary pass. Use the [single-file reversal](../T101/method.md)
in both backgrounds before attributing a changed history.

## Independent checks

Have a separate reader recount the observed rows from the raw files
and confirm the input identities. Reject swapped actor, changed
method, wrong argument, missing negative control, out-of-range slot,
lost duplicate occurrence, changed state and incomplete output.
Publish only screened observations. These tests cover local immutable
inputs. They cannot validate a service match, a stock map or an
unmeasured physical transform.
