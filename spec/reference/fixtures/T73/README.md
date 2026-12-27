# T73 · Does the local producer barrier preserve full-capacity games?

[Findings](findings.md) · [Preflight review](review.md) · [Run and reopen](run.md) · [Independent checks](independent-check.md)

## Decision and scope

Test whether the optional [T69 barrier](../T69/integration.md) records all
and only the scheduled reports from **the same game** on all 54
[T71](../T71/README.md) fields. Standalone sim-30 only. One new series
uses the exact T69 private server and its explicit local flag. The control
is the separately retained T71 series with the ordinary producer. Keep
other editions, historical T52 and T60 failures and every prior attempt.
A new success never replaces an earlier recording. Do not change the
project runner, install a replacement binary, edit a match, manufacture
a report or change what counts as a strict pass.

The producer pair differs in executable identity and pacing policy. An
observed difference is a result for this combination. Attribution to the
flag alone would require a same-private-build flag-off comparison. Keep
network, throughput and licensing claims outside this experiment.

## Freeze before running

* Use the [sim-30 manifest](../../../forms/sim-30/edition.json) with SHA-256
  `166329b5477172a5136a92857a6bca5661dc4e4d9259612e83e2dd2ae6066de4`.
  Verify the entire installation before staging, around each native stage
  and at close. Verify match bytes, tools and capture again after use.
* Require the [T69 build receipt](../T69/summary.json) and exact private
  server SHA-256
  `453288d1ec4a8315c3d66db0d8807e52d44f50b408d3ddd18e331313324acea4`.
  Verify the changed sources, gate header and ordered object-list digest.
  New builds or user-supplied digest overrides are out of scope. Keep the
  ordinary [T71 reader and sidecar](../../../reproduction/pins.json).
  Require the unmodified pinned producer on the T71 side.
* Recreate the original match requests with the [eight T52 batches](../T52/batches.json)
  and the ordinary maximum-seat AI plan. Require each field once, full
  capacity, seed 4165, identical configuration, options, roster and start
  order. Run batch 1 with A29 alone, ceiling 112,000 and 21,600 seconds
  per process. All others use 28,000 and 7,200 seconds. Use speed 10,
  default lead, focus −1 and T51 outputs. No lead override, human slot,
  lobby, recovery, listen endpoint, alternate period, mods or extra flags.
  Only the T73 producer gets `--strict-local-reports`.
* Use a new private directory for every batch. Stage read-only-input
  copies with verified tool identities. Use a fresh offline profile per
  process. Keep execution serial within each batch. Start no comparison
  reader while its producer is still running. Record host interruptions
  and actual worker scheduling separately. Use the original batch order.
  No cross-case worker shares output or app data.

## Evidence by attempt

Retain the ordinary T71 files under their original names. Add a distinct
experiment identity and a separate report-placement verdict. Check the
live result, reader status, access trace, registry, logs, AI roster,
local unmodified recording, every live state, all computed digests and
every recorded report with the existing validators. Reject a cap, launch
error, timeout, crash, fatal warning, incomplete file or interrupted
batch as success. Retain partial evidence at the failed stage. Continue
independent cases after a game-level failure. Abort affected launches
on a tool, provider or application-control failure. Never overwrite a
directory to retry a case.

Keep four verdicts for T73, with an explicit reason or absence for each.

1. **Strict** follows the full existing T52/T71 validation. Keep separate
   result-boundary observations when available. A boundary observation
   cannot convert a rejection to a pass.
2. **Outcomes** independently invoke the T51 reader-result verification,
   including each army's terminal result and beat, even if strict coverage
   fails after producing the required inputs. Preserve both verdicts.
3. **Barrier** requires one unambiguous server closure at live end E, with
   the initial pending bit 0 or 1. Let Q = 50 × floor(E / 50). Require
   E+1 ≤ unit advances ≤ Q+50. Require the initial selection of source 0
   exactly once and no commands besides unit advances and genuine checks
   from that source. Each report from 0 through Q inclusive must occur
   after exactly its beat count of advances and match the corresponding
   live and reader value. Require the final unit advance and no other
   report or trailing data. Do not infer duration from the pending bit.
4. **Combined** requires all three, verified pins and a complete attempt.
   A batch passes only if every expected case passed and all receipts
   match. Keep the distinct legacy combined result for T71, where the
   barrier criterion does not apply. A failed or incomplete attempt
   gives a nonzero command status.

## Independent comparison

Reopen closed batches under their original private paths. Compare each
T71 and T73 attempt by field, complete request and exact match bytes.
Independently verify launch profiles, tool, provider, replay file, input
receipts, diagnostic, summary, strict and outcome records, plus the T73
barrier record. Refuse duplicate, missing or mismatched attempts. Keep
unreadable or incomplete attempts in the denominator as failures. Check
actual report positions from the recording separately from computed
samples. Never count post-result checks as live.

Compare every common server state and computed check. Record the common
length, first differing beat, unequal count and remaining rows on each
side. Compare the reader shutdown tails separately. Record both ends,
teams, builds, individual army outcomes and result beats, access and
registry observations, warning categories, closure marker, report
coverage, advance count, execution times and failures. Classify transitions
in strict status as retained success, retained rejection, improved or
regressed. Never pool results across attempts. Explicitly report changed
shutdown rows and warnings even when both strict verdicts pass.

Keep the raw traces, sync dumps, lane files, recordings, executables,
source copies and absolute paths private. The portable handoff should
contain only screened counts, identities, comparison rows and tests.
Decide on broader use only after all 54 paired comparisons are accounted
for. Require identical live states and computed checks, identical ends,
outcomes and build counts, complete strict coverage on the new arm and
no new execution or content faults. Report all failures and exceptions.
No passing summary establishes a different game's compatibility.
