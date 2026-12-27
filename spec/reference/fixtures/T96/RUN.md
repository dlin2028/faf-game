# Run T96 on an isolated kit

Read [METHOD.md](METHOD.md) before generating inputs. Use Node 24 and
PowerShell in this directory. Default paths expect this study at
`spec/reference/fixtures/T96` beside T95 and T90/clock. For an isolated
copy set `D1_PROJECT` to the absolute inner project root containing
those public studies. The kit argument supplies only the mount path.
These scripts do not launch any native process.

## Offline checks

```powershell
$opts = @('--single-threaded','--max-old-space-size=24','--max-semi-space-size=1')
node @opts --expose-gc offline.test.mjs
```

For the extra disk test set `T96_SCRATCH` to an existing absolute
private directory outside the project. Keep the resulting synthetic
files separate from observations. The checks decode the new mesh and
clip, compare T82 with the numerical contract and reject damaged
event, clock, publication and inventory controls.

## One arm at a time

Use the original verified T90 clock U kit path in `$kit` and a new
private input directory in `$trial`. Never merge trial mounts. Put
all evidence in a separate directory.

```powershell
$arm = 'base'
node @opts study.mjs generate $arm $trial $kit
node @opts study.mjs verify $arm $trial $kit
```

Require 14 files, matching receipt digests and untested observations.
Verify the effective mounts and kit independently. Use the T90 server
and reader procedure with this init.lua and match.lua, speed 10,
cap 32 and focus -1. On the reader include `--view-packets 0` with
its file argument and `--view-packets-entries` with its file argument.
Keep full output, reads, registry, warnings, native recording, live
states, checks, ordered entries and tails. Each role needs its own
clock and startup controls.

For each role use the raw game log and its corresponding qualified
clock U directory and raw clock log. Capture standard output as
UTF-8 JSON only on success. Keep all failures separately.

```powershell
node @opts study.mjs verify $arm $trial $kit $log $clockDir $clockLog
```

If the T90 startup exception applies, preserve that rejection first.
After independent review of the same-kit, same-role control, append
its raw log to the same command.

```powershell
node @opts study.mjs verify $arm $trial $kit $log $clockDir $clockLog $externalLog
```

Require 98 events, 33 clock rows, setupWait 4 and equal event digests.
Record a non-null qualifiedException as a fault. Review all warnings.

## Compare recorded lanes

Create one private UTF-8 JSON object per arm. Each value is an absolute
file path. The example uses PowerShell variables holding these paths.

```powershell
@{
  server = $serverRoleJson
  reader = $readerRoleJson
  states = $serverStates
  checks = $serverDigests
  replayStates = $readerStates
  replayChecks = $readerDigests
  views = $readerViews
  entries = $readerEntries
} | ConvertTo-Json | Set-Content -LiteralPath $manifest -Encoding utf8NoBOM
```

Keep the manifest outside the trial. Supply each command below only
after the preceding arm passes all controls and independent review.

```powershell
node @opts lanes.mjs $baseManifest
node @opts lanes.mjs $baseManifest $spareManifest
node @opts lanes.mjs $baseManifest $loadManifest
node @opts lanes.mjs $baseManifest $fineManifest $loadManifest
```

The first array gives the first differing state, view and ordered
entry beats, in that order. A null value means no live difference.
The tool reads all server and reader state and check lines. It uses
the public packet parser and limits comparison to beats 0 through 32.
It cannot authenticate the assignment of logs, file paths, process
roles, kit identity, actual reads, packet counts reported by the tool,
recorded report or completion. Verify each independently. Preserve
the first failure and all attempts. Never treat a capped diagnostic
as a finished game.
