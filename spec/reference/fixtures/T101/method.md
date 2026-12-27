# T101 · Which sim-32 files change Outer Beacon at 14,400?

[T81](../T81/fresh.tsv) and [T86](../T86/compare.tsv) used identical A29
match bytes. Both live streams first differed at 14,400. No later shared
sample matched. The existing A29 reader traces show no carrier model read.
Test the effect files first. A read alone cannot establish activation,
and reader evidence cannot establish what the server loaded.

## Reproduce both prefixes

1. Recover the closed A29 server streams, match and recording receipts
   from both trials. Verify each against its own run and published pins.
   Repeat each edition once from zero, first [sim-31](../../../forms/sim-31/edition.json)
   (B), then [sim-32](../../../forms/sim-32/edition.json) (T). Compare
   each fresh server with its own historical prefix. Require exact
   agreement and exactly 51 unequal states and two unequal checks
   between editions from 14,400 through 14,450 inclusive, none earlier.
   Stop on drift. The new cap or run conditions could matter.
2. Use the [T52 server](../T52/README.md) and [T33 roster](../T33/README.md)
   throughout. Keep the [production tools](../../../reproduction/pins.json),
   nine ordered FAF 3840 packages, authored A29 field, eight AI seats,
   seed 4165, speed 10, default command lead and exact A29 match SHA-256
   from both trials
   (`0875c2e9ca96ae1aeb48248e82303c6f8a67586a08b7805b18668ed5634f644b`).
   Change only the stop request to `--stop-beat 14450`.
   Use fresh private offline directories and untouched executables.
   No original game data, extra mounts, injected scripts or extra orders.
   No reader launch is needed.
3. Before and after each launch verify the request, match, tools,
   ordered mount configuration and full inventory against the plan.
   For hybrids start with B and take whole authored meshes from T.
   Pin each path, size and digest from its parent. Require exactly
   [seven changed content files](../T85/ordinary-models.tsv).
   C takes only [UAA0310 level zero](../../../changes/2026-12-26-full-frame.md).
   E takes the [five effect models](../../../changes/2026-12-26-effect-names.md)
   at level zero plus URA0104 level one. Keep the hooks and markers
   as shipped. Identify hybrids separately.

## Admit a stopped server

Require exit zero, expected field and ordered seats, no crash or desync,
empty error, `ended=false`, `stoppedBy=--stop-beat`, last beat 14,450
and 14,451 beats. Require all 14,451 consecutive 16-digit hexadecimal
states and 290 ordered 32-digit checks at multiples of 50 from zero.
Reject missing, malformed, duplicate or extra rows.

Verify closed recording length and digest around an independent
[command scan](../../replay.md) to physical EOF. Check the 3840 header,
options, seed, map, armies and [sole server source](../../../changes/2026-12-24-trial.md).
Require one selection of source 0, [14,450 to 14,549](../T33/stops.md)
unit advances and a final Advance. Allow only VerifyChecksum otherwise.
Require identical ordered inputs through the cap across all arms and
both historical games. Keep surplus advances and report placement
separate. Check each present report against
its own scheduled live check, source, order and [position](../../../changes/2026-12-26-report-boundaries.md).
Retain every absent report as a recording gap. Never substitute a report
for a live check or decide the live comparison by arrival time. Stop on
failed admission. Preserve rejected attempts. Mark unopened cases untested.

## Separate the changes

Run E then C. For every hybrid classify by exact equality of **both** live streams
through 14,400, including that beat. Predict the same parent on the
held 50 states and check at 14,450 before examining them. Record first
differences, counts and unequal intervals against both parents. Stop on
a third trajectory, split verdict or failed prediction.

| E | C | Prediction supported on this prefix |
| --- | --- | --- |
| T | B | Effect files suffice. Proceed to the split. |
| B | T | Carrier suffices. Recheck provenance given the reader evidence. |
| B | B | Only the combination reproduced T. |
| T | T | Either change reproduced T independently. |

For the first row only, split E by [T79 caller](../T79/attribution.md).
Test UAA0203, UES0202 and URS0201 together against the complementary
URA0104 and XSL0303 group, each on B. A single responsible unit predicts
one T and one B. Stop on any other pattern. Split only the T group by
taking its first listed unit versus the rest until one remains. Count
URA0104 once, retaining both levels. If isolated, split its levels
by the same rule.

Freeze the candidate file, then independently restore only that file
to B in the full T background. Predict B throughout. Any difference
rejects the single-file rule. Never search other subsets to rescue it.
Check first differences independently from raw rows, including both
14,400 values and the following check. Publish only screened identities,
counts and exceptions. Keep raw files and paths private.

This tests file sufficiency on one local trajectory. Warning ordinals
give no beat. A causal selector claim would need independent evidence
of the exact actor and operation by the first difference. Even an
isolated URA0104 file changes more than a name. No server disk trace
is assumed. No inference about a natural result, original map, strict
playback, peer or service follows.
