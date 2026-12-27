# Run the T98 selector test

Use Node 24 and PowerShell in this directory. Follow [METHOD.md](METHOD.md)
and the [frozen plan](plan.json). Keep all generated inputs, manifests,
logs and native output private. These commands do not start scfa-re.

## Check the tools

Use the inner project containing the public T96 fixture and T90 clock.
If you run these modules elsewhere, set `D1_PROJECT` to the absolute
inner project root. Leave `D1_V2` unset. Use one process at a time.

```powershell
$opts = @('--single-threaded','--max-old-space-size=24','--max-semi-space-size=1')
node @opts offline.test.mjs
```

The tests use fabricated buffers, events and packets. Keep them separate
from native observations.

## Run one case

1. Start with `DB`. Use `PB` only after DB passes. Before generating `DF`,
   require a passing DB versus PB comparison. Recheck DF before `PF`.
   Stop on the first failure. The commands do not authorize opening
   the next case.
2. Use the absolute `$kit` path of the verified sim-32 clock U kit.
   Choose fresh, separate absolute paths `$sampled` and `$clean` for the
   input directories. Keep all evidence outside them.
3. For the current case, generate each input set once. The example
   uses DB. Require 14 files including the receipt. Compare the two
   receipt digests for each mode.

```powershell
$case = 'DB'
node @opts study.mjs generate $case sampled $sampled $kit
node @opts study.mjs verify $case sampled $sampled $kit
node @opts study.mjs generate $case clean $clean $kit
node @opts study.mjs verify $case clean $clean $kit
```

4. Check all 13 files against [T96](../T96/METHOD.md). Decode both meshes
   and the clip independently. Check the selector, query omissions and
   actions. Follow the [clock procedure](../T90/clock/RUN.md) for the kit,
   controls and role setup.
5. Record one sampled server at speed 10 through beat 32. Use the
   untouched recording twice at focus -1, first clean and then sampled.
   Use the same sampled directory for the server and the sampled reader.
   On both readers capture `--view-packets 0`, `--view-packets-entries`
   and `--blueprint-order`. Preserve every raw column and shutdown row.
6. After each role, verify its log against the corresponding clock.
   Set `$mode` to `sampled` or `clean` and `$directory` to its input
   directory. Save the successful standard output as UTF-8 JSON.
   Retain any rejection before using the [startup exception](../T90/clock/DESIGN.md).
   Append `$controlLog` only for an independently qualified same-kit,
   same-role control. Report the fault.

```powershell
node @opts study.mjs verify $case $mode $directory $kit $log $clockDir $clockLog
node @opts study.mjs verify $case $mode $directory $kit $log $clockDir $clockLog $controlLog
```

Require 33 clock rows and setup wait 4. Verify 98 sampled events in
each sampled role and nine clean events. Require identical projected
event digests. Clean has no birth IDs. Use the matching IDs from both
sampled roles.

## Check the completed cases

Create one private UTF-8 JSON manifest per case. Set `$advances` to
the independently decoded count of advances in that recording. Use
absolute paths for all other values. Each `role` path points to a
successful verification result. Each `checks` path points to computed
checks. Keep the stored report separate.

```powershell
@{
	server = @{role=$serverJson; states=$serverStates; checks=$serverChecks}
	clean = @{
		role=$cleanJson; states=$cleanStates; checks=$cleanChecks
		registry=$cleanRegistry; views=$cleanViews; entries=$cleanEntries
	}
	sampled = @{
		role=$sampledJson; states=$sampledStates; checks=$sampledChecks
		registry=$sampledRegistry; views=$sampledViews; entries=$sampledEntries
	}
	advances = $advances
} | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $manifest -Encoding utf8NoBOM
```

Run the command for the completed cases only. Keep stdout, stderr
and exit status separately.

```powershell
node @opts lanes.mjs $dbManifest
node @opts lanes.mjs $dbManifest $pbManifest
node @opts lanes.mjs $dbManifest $pbManifest $dfManifest
node @opts lanes.mjs $dbManifest $pbManifest $dfManifest $pfManifest
```

Each JSON line reports one case or comparison. `shared` counts all
common reader packets. `coverage` includes validated unmatched packets
by side, with the first unmatched beat and entry totals. Compare
only beats 0 through 32 across treatments. Check `first`, `changed`
and `firstMiss` in both reader modes. Inspect `entries` for every
changed key and digest. `columns` identifies changed packet digests.
The PB versus DF comparison runs last. A missing input, failed
control or failed prediction gives a nonzero exit. Preserve the
first failure. A failed publication prediction leaves qualified point
readings intact.

Verify role and file assignments independently. Check the exact
registry contents, tools, ordered mounts, reads, recording identity,
advance count, stored check, warnings and exits. The comparison trusts
the supplied manifest and the successful role results. A local capped
test cannot verify a finished game or FAF service interoperability.
The separate sign test requires a new receipt and procedure.
