# Start and replay the atlas at full capacity

This test measures each [new world](../atlas/README.md) against its own independent playback through beat 75 inclusive. It makes no claim about natural victory, peer compatibility, or stock recordings. Keep the [natural finish test](2026-12-24-trial.md) separate.

## Inputs

Use a previously verified private installation on Windows with Node 24. Supply the manifest SHA-256 returned by the trusted build or verification step. Run the following command in the project directory.

```text
node tools/atlas-trials.mjs [--duel] INSTALLATION NEW_RUN_DIRECTORY MANIFEST_SHA256 [A12 A51 ...]
```

Without case arguments, run A01 through A54 once each. Accept unique case labels only. Label partial runs as subsets. A full capacity pass requires all 54 worlds, 277 occupied slots, 4,104 matching live states, and 108 matching scheduled checks.

* Check the complete installation against the pinned manifest before and after the batch. Require the declared engine, FAF packages, mount order, and local scenarios. Check each selected map's terrain, scenario, save, and script against the manifest for that pair.
* Stage only the [L02](../reference/fixtures/L02/builds.tsv) server, headless reader, and Lua archive from `.tools-build/src`. Verify their hashes. Use a new directory for each process with private preferences, cache, temporary files, and vault. Run offline without a listener, desktop, mods, or human players. At most two cases may run together.
* Use the [standard match format](2026-12-24-trial-plan.md), the catalog's local version 1 scenario path, seed 9821, all 33 typed defaults, speed 10, and `--stop-beat 75`. Fill every slot. Cycle factions 1, 2, 3, 4. Alternate teams 2 and 3 and personalities `easy` and `adaptive`. Keep numeric slots, start spots, and colors one-based. The [catalog](../atlas/catalog.tsv) defines the army name at each slot. For A51 the names must run from `ARMY_8` down to `ARMY_1`.
* Record launch arguments, input identities, exit statuses, logs, and untouched native outputs. Verify the match and tool inputs around each launch. Verify recording size and SHA-256 before and after parsing and playback. Pass only the fresh server recording to the reader.

## Evidence required for each case

1. Both processes must exit successfully. Reject errors, setup failures, crashes, timeouts, desyncs, and mismatches. Count and retain warnings by process even when the samples agree. Preserve failures and return a failing exit status if any case fails.
2. Require the expected server map, title, ordered players, teams, computer control, and empty result tokens. Check AI identities and factions in any supplied statistics. In both logs check the army creation order and AI participants. Compare the observed AI archetype per slot. Require 76 beats, last beat 75, an empty error, `ended=false`, and `stoppedBy=--stop-beat`. Report early ends as failures.
3. Parse the raw [replay](../reference/replay.md) through its final Advance. Require revision 3840, the match seed, map and scenario, exact options with the five simulation fixes, no cheats or mods, and one selected source named `server`. Check every seat's complete setup and absent controllers. Require one-beat Advances covering the live interval with at most 98 extra. Reject unexpected commands.
4. Replay at focus -1. Require the expected army count, zero desync reports and mismatches, no crash, and the forced-stop verdict `ended=False`. Require the reader's packet count to equal the Advance count plus three. Check the entire reader schedule. Count shutdown packets separately.
5. Require consecutive 16-digit published states and 32-digit native checks in hexadecimal. Compare every live state by beat, including beat 75. At beats 0 and 50, compare the server's checks with both the recorded VerifyChecksum reports and independent reader checks. Reject missing, extra, malformed, reordered, or differing samples. Report the first difference in each failing comparison.
6. Apply the [access and registry rules](2026-12-24-access.md) to the reader. Require positive data operations for the selected world's files and the expected faction commander models. Verify the scenario descriptor via the manifest, match, and recorded header. Only the reader supplies a disk trace. Check all 5,334 registry positions.

Keep a per-case verdict and a batch `summary.json` in the private run directory. The summary must distinguish requested coverage, successful comparisons, warnings, and failures. A failed case cannot contribute to the passed totals.

## Compare two-seat starts with T02

Use `--duel` in a separate run directory to apply the [T02 launch settings](../reference/experiments.md). Keep the same local scenario, full FFA definition, seed 9821, 33 defaults, speed, and stopping beat. Occupy only slots 1 and 2. Use factions 1 and 2, teams 2 and 3, and AI personalities `easy` and `adaptive` respectively. On A51 this selects `ARMY_8` and `ARMY_7`. A complete run covers 108 occupied slots.

Apply every native and independent playback check above to these seats. Only a successful trial supplies evidence for comparison. Use the catalog's `source` solely as the lookup key for the measured [checks](../reference/fixtures/T02/starts.tsv) and [states](../reference/fixtures/T02/states.tsv). Reject absent, duplicate, malformed, or incomplete reference data. Require the same beat sequence as the live capture. Never send a comparison key to the engine.

Compare all 76 native live states and both live checks against T02 by beat. Count matches even after the first difference. Record the first differing beat and both values separately for each sequence. Report how many worlds first differ at each beat and how many match the entire sequence. Keep T02 results separate from the native pass totals. A matching sample cannot prove identical terrain, stock replay compatibility, or peer agreement.

Exit 1 for a failed trial or invalid input. Exit 2 for a successful native run with T02 differences. Exit 0 when all required comparisons agree.
