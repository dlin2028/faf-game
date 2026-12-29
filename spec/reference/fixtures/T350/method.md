# T350 · Relocated installation without a stock map mount

## Review of T340 and scoped diagnostic rule

T340 stopped its partial disk audit at a literal `open ` record with
one trailing ASCII space and no operand. All six sim-91 readers emitted
it once, after opening the pinned recording and resolving the Lua version,
before listing hooks. The record carries no physical path, operation result
or field identity. Report its one-based row and count it in raw opens.
Keep physical attribution incomplete and count zero data reads from that
row. A named file access cannot be derived from it. Preserve the standard
successful reader audit and its rejection of all malformed rows.

For these six negative probes only, permit the partial diagnostic to
continue through one such record in that initial sequence. Reject a second
one, another position, another spelling, missing operands on any other
operation, and every disallowed path, including after the empty open.
Require the observed map of kit init, tool manifest read, pinned replay
open, stat and map of the installed Lua version, with the stat of the
installed Lua rule initializer immediately before or after the empty
open. Check all remaining rows and all mounts. Record successful named
reads, stats and virtual lists separately. Do not assign the empty open
to the map. Treat any observed map data, loaded marker, simulation state,
scheduled check or nonzero beat count as contrary evidence.

Identify a failure at map load only from exit 4 without process error,
the exact expected binary map in the native reader's load error, zero
beats, last beat -1, zero digests, no crash, no end and an ordered map
reader start, path-not-found warning and abort for the same map. Require
the complete mount list including the private simulation generation,
named input, tool and initialization reads and the six observed package
families (effects, env, lua, meshes, projectiles and units). There is no
physical simulation hook data read in these early exits. Missing diagnostics, partial
traces, mismatched fields and unrelated errors cannot establish this
classification. The original source of an empty operand remains unknown.
Do not infer a successful dependency audit, state, outcome or lobby result.

Recheck a closed execution without changing it. Rebuild each expected
launch and compare all arguments, environment and watchdog. Require the
recorded post-run identity check, exact inputs, pinned tools and present
output hashes, including any optional state or check files, and revalidate
the ordinary control from its recording and evidence. Recompute the six
verdicts from the captured files. Reject altered or unindexed captures.
Run fresh in an unused external directory when collecting new evidence.
Keep verification output separate. A complete negative diagnostic exits
2 and an inconclusive run exits 1. Neither is a stock compatibility pass.
Publish only selected counts, identities, row numbers and outcomes.

This private experiment checks the S1 local control and the first failed
stage of six S4 replay loads. Use the revision and provenance rules in
faf-game/spec/GOAL.md and FAF3840.md, the screened fixtures T289 and T288,
and spec/changes/2026-12-24-access.md. Keep all runs private. No service,
desktop, installed peer, registry intervention or system configuration.
No simulation or attachment change is under test.

## Inputs

* Supply one already relocated clean installed directory and its edition.
  Use the screened edition manifest pin from spec/forms/<edition>/edition.json.
  Recheck the complete installed tree, the 191 declared external files and
  exact init.lua before and after all trials. Do not copy or modify the kit.
  Reject stock folders, unexpected entries, changed inputs and links.
* Permit only server_x64.exe, headless_x64.exe, scfa-lua.nx2 from the
  project diagnostic build, staged once with T289 tool byte and SHA-256
  checks. Keep the engine and game identities, ordered package mounts,
  manifest digest, recording digests and launch parameters.
* Six opaque native recordings S09, S11, S29, S30, S50 and S52 in this order.
  Use a supplied directory with S09.scfareplay, S09/game.scfareplay or
  S09/server/game.scfareplay and equivalent paths for the other five, or
  paths.json with exactly those six keys and absolute local recording paths.
  Resolve only these explicit handles. Require T289 stock-results.tsv sizes
  and SHA-256 before and after playback. Do not parse or alter these inputs.
  Use the expected map ID from the screened row. No stock provider, search,
  mount, scenario substitute, cached user data or conversion.

## Procedure

Use an unused output directory outside the project. Give each child its
own empty home, local and roaming data, vault, temp and preferences.
Use the environment allowlist and reader command in tools/replay/reader.mjs,
only local networking and the pinned kit init, default fixes and focus -1.
Use the local server command in tools/trial.mjs. Preserve every exit,
watchdog failure and diagnostic in a distinct run directory.

1. Run the independent Relay Plain two-seat plan with seed 4165,
   default options, server speed 10, limit 28000 and a 900 second watchdog
   per control process. Close and hash the native recording, check it again
   before and after reading, and verify this newly written control with
   tools/evidence.mjs, tools/access.mjs and tools/replay/outcomes.mjs.
   Require natural completion, exact game identity, local command authority,
   every state from beat zero, checks every 50 beats including stored reports,
   the native end beat, both armies' results, exact mounts, 5334 ordered
   registrations, model and independent map reads. Keep strict report
   failures separate from live state or result differences.
2. Open each opaque recording on the same reader with no map override.
   Use a 120 second load watchdog per case. Preserve any unexpected playback
   and classify a timeout separately. Count actual read, map, open, stat,
   list and listed operations. Attribute each physical operation to the
   allowed kit files, mounted package members, exact tool manifest, exact
   recording or process-private simulation generation. Reject malformed
   paths, undeclared roots, traversal, cache substitution and extra mounts.
   Count registration, state and check rows and preserve the first diagnostic
   identifying the missing map, if one exists. A failure before beat zero
   is a load failure only if supported by the native diagnostic and trace.
   A missing diagnostic or trace leaves attribution unresolved. Distinguish
   an absent file from an attempted read and a successful data operation.
3. Report the control result independently of each load. Keep no-map load
   failures visible even when the diagnostic ran as expected. Do not infer
   state equality, divergence beats, lobby success, S5 exchange or stock
   map support. The reader's engine trace excludes OS activity and server
   reads. Record server mounts separately. No OS-wide audit is claimed.

## Sensitivity

Use synthetic rows to challenge unexpected mounts, alternate resources,
cache reads, path traversal and false positives from unrelated failures.
An observed first state or actual stock file read contradicts a proposed
pre-simulation missing-map classification. A successful launch alone
does not establish a pass. Check CLI argument and pin errors without
starting native processes before the kit is ready.

## Reproduction

Use Windows x64, Node 24.24 or a compatible Node version, and the pinned
diagnostic tools in the project's `.tools-build/src`. Supply the project
root in `$project`, verified sim-91 in `$kit`, the private recording handle
directory in `$handles` and the original closed execution in `$closed`.
Use absolute paths. Run from a private working directory outside the
project, kit, handles and closed results. Each output name must be new.
Use one of the two execution commands according to the available inputs.

```powershell
node --test "$project/tests/stock-entry.test.mjs" "$project/tests/access.test.mjs"
node "$project/tools/stock-entry/run.mjs" sim-91 $kit $handles review91 --review $closed
node "$project/tools/stock-entry/run.mjs" sim-91 $kit $handles fresh91
```

The review mode launches no children. It requires the original private
directory layout and paths to verify every reader and server launch.
New executions write their own closed records. The two tables
`relay.tsv` and `stock.tsv` are emitted for a completed negative diagnostic.
All other output remains private. The win, loss and beat totals come from
the live result and replay outcomes. In the stock table, `referenceEnd`
comes from T289. Operation counts include the unresolved open.
`namedData` counts named read, map and open trace rows. `namedMapFiles`
counts distinct map file targets of those operations. Neither count
establishes bytes transferred. Map start, path warning and abort row
numbers refer to the native game diagnostic. The loader error row refers
to standard output. All row numbers are one-based. Absence of emitted
registration, state or check rows describes the available observations
only. Repeated runs can interleave the background worker differently.
Preserve new observations when a trace falls outside this measured scope.
