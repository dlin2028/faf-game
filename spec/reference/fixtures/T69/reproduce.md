# Reproduce the T69 checks

## Screened evidence

Run from this directory with Node 24. These commands read the included tables and start no compiler or game.

```text
node audit.mjs
node --test gate.test.mjs
```

The [audit](audit.mjs) checks the [table hashes](summary.json) after LF normalization, original cohort totals, positions, terminal samples, per-army observations, warnings and the producer identities. The tests pin the observed rejections. A passing audit means the historical failures are still present.

* [positions.tsv](positions.tsv) lists T52 and T60 separately. Each `lags` entry is A minus B, in recording order at 50-beat intervals starting at zero. The `issue` column identifies a missing or extra scheduled beat. The next three columns give the actual producer, reader and recorded values for that beat where present. A dash means unavailable or inapplicable. The state and check file digests cover the original live sample text including beat labels.
* [native.tsv](native.tsv) records every bounded and natural-end attempt on sim-29, including rejected controls and the recorded advance positions. State and check hashes cover lowercase hexadecimal samples in order, one LF after each, without beat labels. The final six columns are reader access operation counts.
* [warnings.tsv](warnings.tsv) gives separate engine warning categories per process. [outcomes.tsv](outcomes.tsv) retains natural-end result strings, result beats and build counts in army order. Its reader hashes include the full original sample text including beat labels and shutdown rows. Sync and lane hashes cover the original binary and CSV files respectively.
* [summary.json](summary.json) identifies sources, producer build, pinned comparison tools, installation and match hashes. `objects` is the SHA-256 of UTF-8 JSON for the ordered pairs of link input name relative to the Release directory and file SHA-256. The two private replacements use the original object names in that list.

Read the [terminal bound and recorded identities](receipt.md) before running the native experiment.

## Optional native experiment on Windows

Use a new, local working directory and keep its contents private. The commands below assume PowerShell, Node 24 and a copy of this fixture named `portable` immediately inside that directory. Run from the working directory. The build and experiment scripts only create fresh sibling directories of `portable` for their outputs. Use a new directory for each attempt. Hold the workstation to one native trial process at a time.

Supply these absolute paths as PowerShell variables in the current session.

| Variable | Existing local input |
| --- | --- |
| `$Project` | Standalone project root with the pinned tools in `.tools-build/src` |
| `$Engine` | Public scfa-re source tree at `3478e1617c8d20e97d5ec1789c58b70ebf759406`, including the toolchain under `tmp/llvm/bin` |
| `$Release` | Existing compatible Windows x64 Release Ninja directory for that source, built with the server target, compile database, precompiled header and all object inputs present |
| `$Sim29` | Existing project provider with manifest `d79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32` |

The observed build used clang-cl and lld-link with MSVC tools 14.44.35207 and Windows SDK 10.0.26100.0. The [build recipe](build.mjs) is specific to this Release layout and its 864 link inputs. It reads compiler and linker settings from the trusted local build. It does not invoke Ninja or CMake. It checks the source hashes before inserting the new code at pinned line offsets. It redirects the two compiler outputs, response files, logs, temporary profile and link outputs to the new directory. Keep external Windows libraries and build inputs unchanged.

```powershell
node portable/build.mjs $Release $Engine build
Get-Content -LiteralPath build/receipt.json
```

Inspect the new receipt before using a new executable. Locally generated paths and debug data can affect binary hashes. The recorded private producer is `453288d1ec4a8315c3d66db0d8807e52d44f50b408d3ddd18e331313324acea4`. For a different locally built executable, use its separately verified SHA-256 as `$LocalPin`. The runner also requires the original compiler, linker, source, changed source, gate header, ordinary tool and match identities. A new executable pin names a separate experiment. Never replace the production pin.

```powershell
node portable/native.mjs $Project $Sim29 build caps run "--binary=$LocalPin"
node portable/native.mjs $Project $Sim29 build natural run A13 "--binary=$LocalPin"
```

Omit the final argument for the recorded producer digest. Each command uses one low-priority local child at a time, private tool copies and profiles. The [runner](native.mjs) saves the plan before launch and a closed capture receipt before playback, then compares the complete live and reader streams. It checks all three arms even when a control misses a report. It exits 1 on a strict rejection. An exception also fails the command. Inspect the complete summary before interpreting any exit. A missing summary indicates incomplete evidence. The original bounded run returned 1 with five rejected controls. The natural run returned 0. New timings may alter the controls.

Reopen both attempts without launching any native process by replacing `run` with `check` in those same commands. This verifies the private files, original launch paths and results. It returns the original rejection status. A replay may never be modified to reproduce the recorded counts.

## Private historical recheck

Only the holder of the retained T52 and T60 directories can regenerate the historical table. `$Atlas52` contains the original `batch1` through `batch8` and `t60-lead1` and `t60-lead2` directories. `$Sim26` identifies the original provider directory for launch path comparison and the manifest read. Keep the original absolute locations for private launch rechecks. The following commands launch no native process.

```powershell
node portable/history.mjs $Project $Atlas52 $Sim26 history
node portable/screen.mjs $Engine build history caps natural screened
node portable/audit.mjs screened
```

Use [screen.mjs](screen.mjs) only after the private checks have completed. It compacts an existing set of receipts. It does not replace the private checks. The historical recheck requires the original launch, match, build, recording, log, access, registry and T51 outcome evidence. No additional game installation or external files are required for the portable tests above.
