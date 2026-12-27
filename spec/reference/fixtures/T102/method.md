# T102 · Exchange two native Arsenic Ford recordings on sim-33

Test one offline FAF 3840 game per installation and four fresh playbacks.
The [D11 additions](../../../paint/d11/edition.md) change desktop textures.
Predict unchanged play, strict recording coverage and agreement in both
directions. A missing stored report can coexist with identical computed
states. A shared change could pass both cross-reads. Test these possibilities
against the recording bytes and the earlier A16 observations separately.

Arsenic Ford minimizes twice the server time plus four times the reader
time across the [54 T86 rows](../T86/runs.tsv). Its 44,133 ms server and
10,922 ms reader imply 131,954 ms for six processes before setup.
This is a scheduling estimate. The [earlier exchange](../../../reproduction/readers.tsv)
also covered A16. Keep the historical reproduction trial on sim-24.
Preserve its inputs, prior receipts and the sim-32 production default.

## Freeze the pair

1. Select sim-33 explicitly. Verify two distinct relocated trees against
   the [edition pins](../../../paint/d11/edition.json). Count regular files
   excluding the manifest. Reject links, extras, substitutions and stale
   editions. Compare all 6,295 generated files and the 191 [runtime
   inputs](../../runtime-inputs.tsv) by path, length and SHA-256. Keep
   the 14 production additions exclusive to P.

   | Role | Files | Manifest SHA-256 |
   | --- | ---: | --- |
   | P, production | 6,500 | `a56f195d79239493f98f2236e9361e042ef0113fa59a91908524ecfab7aeb68f` |
   | I, independent | 6,486 | `9816adf7ce8d3da7d6c6b746bf2fa8f4da079bfc1cf1c4f4137b6d7153e652c9` |

2. Use only the three [tool pins](../../../reproduction/pins.json)
   under `tools`. Follow the [native setup](../../experiments.md) with
   each tree's own init and nine ordered packages. No original files,
   extra mounts, fallback, desktop, network, modified producer or probes.
   Use fresh private directories for each process. Check ownership and
   available memory and disk before launch. Run at most six processes,
   one at a time, with the [T52](../T52/README.md) timeout of 7,200 seconds each.
3. Use a one-case [plan](../../../changes/2026-12-24-trial-plan.md)
   with only `scenario` set to `arsenic_ford`. Require
   `/maps/arsenic_ford.v0001/arsenic_ford_scenario.lua`,
   seed 4165, 33 typed defaults, normal command lead, speed 10 and
   limit 28,000. Use Test1, faction 1, team 2, rushcheat and Test2,
   faction 3, team 3, easy in [slot order](../T33/README.md).
   Require [T86 A16](../T86/fresh.tsv) match SHA-256
   `daa06065414fd6aaef812d8542e5c1c14ea2728d3a676e7545393f69530a98b1`.

## Run once

1. Start P's server, then P's reader. Repeat independently on I.
   Verify tools, installation, ordered mounts, request and match before
   and after each stage. Seal each closed recording by length and SHA-256.
   Recheck both around every inspection and playback.
2. Compare both live streams through natural end. Hold back reciprocal
   playback until both local pairs pass. Open P's unchanged file on I,
   then I's on P. Preserve the original writer request. Apply the
   [transfer checks](../../../reproduction/native.md) with the sim-33
   pins in writer and reader order. Only the consumer manifest field may change in
   the request. Keep the recording at its original path.
3. Apply the [strict trial](../../../changes/2026-12-24-trial.md) to
   each pair. Require clean exits and zero desyncs. Verify the actual
   two-army load at focus −1, all 5,334 registrations and [positive
   reads](../../../changes/2026-12-24-access.md). Require the reader's
   own content mounts. Admit I's reproduction model labels only under its exact
   verified ledger and manifest. Compare warning classes by role with
   [T86](../T86/fresh-warnings.tsv).

## Predictions and rejection

* Require 4,124 consecutive live states through beat 4,123 and 83
  scheduled checks from zero through 4,100 at intervals of 50.
  Compare every value across servers and against both readers of each
  file. Compare shutdown states 4,124 and 4,125 separately between
  those readers. Require builds 184 and 69 in slot order.
* Scan both [recordings](../../replay.md) independently to physical EOF.
  Require the exact header, one selection of server source 0, 4,124
  through 4,222 unit advances, a final Advance and only the 83 ordered
  matching VerifyChecksum reports otherwise. Check each [report
  position](../../../changes/2026-12-26-report-boundaries.md).
  Separate recording gaps from differences in computed values. Different
  files may vary in advance surplus, report placement and digest.
* Use the ordinary [T51 outputs](../T51/README.md) on all four readers
  with `--lane-sizes` and `--sync-dump`.
  Require first GameEnded at 4,123 and the [last army results](../T86/armies.tsv)
  to match each server, army 1 `victory 10` at 4,093 and army 2
  `defeat -10` at 4,041. Check both shutdown rows. Independently
  compare state and check file digests with [T51 A16](../T51/controls.tsv)
  and lane and Sync receipts with [T86 A16](../T86/outcome.tsv).
  Record any drift from those controls separately from pairwise disagreement.

Require two successful games, four strict reads and all predictions.
Stop scheduling at the first rejection, changed input, new warning
class, timeout, forced stop or missing evidence. Preserve each attempt.
Record the first differing beat and lane, unequal counts, extra rows
on each side, report exceptions and separate outcome and strict verdicts.
Distinguish incomplete evidence, disagreement and unopened cases. Keep
raw files, paths and handles private. No replacement run or wider sweep.
Success covers only A16 on two local providers sharing scfa-re. It cannot
establish D11 texture use, original-map agreement, peer exchange or service
acceptance.
