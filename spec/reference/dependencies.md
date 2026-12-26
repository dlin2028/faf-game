# Which files must faf-game replace?

This addendum corrects the initial inventory with a measured dependency boundary for one run. The reference stack is the supplied x64 engine at revision `3478e1617c8d20e97d5ec1789c58b70ebf759406` playing FAF 3840. The compatibility target is a replacement for the inputs that stack obtains from the installation called `game`. Keep the existing engine and versioned FAF rules as separate dependencies when permitted. No build or play step may open that installation or its archives. This boundary does not establish redistribution rights to the engine or the FAF packages.

## Observation T01

On 24 December 2026 a private observer launched the supplied executable on `SCMP_001` with an empty preferences fallback, sound, Steam and telemetry off, and no remote peers. The desktop client recorded 5,016 bytes and quit at the requested simulation tick 180. Its built-in headless runner read that same recording with focus on army 0, the usual engine hooks and simulation fix mask `0x1F`. It loaded ten armies. It produced 190 packets numbered 0 through 189. The last observation had simulation tick 188. Early termination left the result unset. This is a startup and partial-play test. It has no winner and cannot verify end-of-game behavior.

The [pin table](fixtures/T01/pins.tsv) identifies the executable, overlay, reference archives and private input by SHA-256. The recording stays with the assessor. The table does not pin every engine hook or system dependency. The engine checkout, selected toolchain, enabled hook directories, and the runtime math library remain part of the build identity.

An assessor can repeat the procedure with lawful reference inputs. Use fresh working, log, cache and preferences locations and stop on unexpected fallback. The initial run used defaults because the desktop preferences loader prepended its own directory to the supplied absolute path. An absolute preferences argument alone gives no isolation guarantee.

```text
main_x64.exe /init <reference-init> /nosound /notelemetry /nobugreport /nosteam
  /windowed 1024 768 /map SCMP_001 /exitattick 180 /savereplay <recording>
  /prefs <unused> /cachedir <cache> /log <log>

main_x64.exe /replaykeyframes --replay <recording> /init <trial-init>
  /nosound /notelemetry /nobugreport /nosteam /prefs <unused>
  /cachedir <cache> /log <log> --focus 0 --bot-obs view.jsonl
  --bot-obs-every 1 --disk-trace access.txt --blueprint-order ordinals.txt
  --digests digests.txt --state-digests state.txt
```

Each block denotes one invocation. The second call uses the exact same file for each trial. A new recording may have a different random seed, commander, setup or order stream. Compare its variants to its own baseline. Do not expect a different recording to match these digests.

## Resolution rules

Build the data path in a new Lua state, before the world loads. Supply a one-based dense array `path` of records with nonempty physical directory or archive string `dir` and virtual root string `mountpoint`. The engine walks these records in table order. Populate `hook` with the single directory `/schook` for this trial and set `protocols` to an empty table. The engine adds its own `/scfa` hooks. Preserve their revision. The desktop executable's companion archive can supply further engine overrides. A test that changes those inputs needs a fresh comparison.

For the reference, resolve these nine `.nx2` archives from `faf/gamedata` in the listed order, each at `/`.

| Position | Basename | What it supplies in this experiment |
| ---: | --- | --- |
| 1 | effects | Effect blueprints and supporting scripts |
| 2 | env | Environment blueprints and resources |
| 3 | etc | Mounted by the launcher. Its necessity remains open. |
| 4 | loc | Locale tables |
| 5 | lua | Game rules, simulation modules and script interfaces |
| 6 | meshes | Shared mesh definitions |
| 7 | projectiles | Projectile definitions and behavior |
| 8 | textures | Some texture lookups and payloads |
| 9 | units | Unit definitions and behavior |

The `faforever.faf` digest in the original inventory identifies an available archive. The traced launcher did not mount it for this session. Do not infer a required mount from an archive's mere existence. The same applies to `modules.nx2` and `schook.nx2`. No additional community map or user mod belongs in this reference profile.

After these nine mounts, the **reference** uses stock archives and loose folders. For the standalone product, supply a single independently authored root with the virtual paths the engine resolves from those providers. Keep its priority below the FAF mounts. Reject accidental duplicate paths inside a provider, case aliases and path traversal. Keep the physical inputs free of dependencies on previous user files, redirected directories and installation lookups. Verify actual winning paths, including redirects, against the pinned providers. Recheck the chosen engine hook policy independently of the data mounts.

See `src/moho/misc/StartupHelpers.cpp` under `CollectMountPointsFromLua`, `ApplyHookDirectoriesFromLua`, `CreateEngineFileSystem` and `AppendEngineHookFolder`. The trace comes from `src/moho/misc/FileWaitHandleSet.cpp` under `DISK_TraceAccess`. It records successful metadata queries and some read attempts before the copy completes. It cannot establish that no absent name was queried. Scan operating-system accesses separately before certifying isolation.

## Exact path handoff

[access.tsv](fixtures/T01/access.tsv) contains all 3,330 distinct paths in the installation touched by this replay. The table includes paths that proved dispensable for this one input. It contains no file contents. [classes.tsv](fixtures/T01/classes.tsv) groups them by role.

* Normalize physical archive member separators to `/`, use lowercase for these case-insensitive lookups, drop the physical directory and archive name, and put one leading slash before the virtual path. For loose files preserve the virtual mount. Do not normalize an ID inside a command or recorded Lua value this way.
* `provider` identifies the observed container, or `folder` for a loose path. `stat`, `map`, `read` and `open` count the corresponding trace events. `map` means memory mapping a file. A row with only `stat` proves a positive existence lookup. The remaining rows require checking whether the consumer used any bytes. A lookup in this run can become a payload read after a build order, a death or a map change.
* A `both` row was also observed under the reduced mounts. A `full` row appeared only in the complete reference. Six such paths cover one directory query and five mod metadata files. Their absence had no effect on this partial replay. A multiplayer game selecting those mods would be a different tuple.
* In the reduced run 3,231 paths had metadata queries only. The other 93 comprise 38 models, 51 textures, a wreckage prop, the terrain container and two scenario companions. Starting from a lobby also needs the scenario definition. This replay already contains scenario information.
* This trace is for simulation. It does not specify the full desktop rendering, audio, font or front-end file set. If a separate renderer presents the game, it can supply its own art without adding those paths to the simulation. Unsupported lookups must be diagnosable.

For a mesh definition, remove the suffix starting at the final underscore in its source path, or keep the entire path if there is no underscore. For an empty model field, probe that prefix followed by `_lod`, the decimal zero-based LOD and `.scm`. The four default texture suffixes are `_albedo.dds`, `_normalsTS.dds`, `_SpecTeam.dds` and `_lookup.dds`. An explicit mesh path resolves relative to the definition. A missing fallback leaves the corresponding name unset. Supply the correct set of positive and negative lookups, including assets used only by a later unit. Inventing every possible texture path also changes the input. See `RMeshBlueprintLOD::Init` and `ResolveExplicitOrFallbackPath` in `src/moho/resource/blueprints/RMeshBlueprint.cpp`.

## Registration and comparisons

The first run registered 3,701 meshes and 1,633 other blueprints. The native content-table diagnostic printed `08648a5f2f4a571b`. Compare the full sequence of 5,334 IDs independently of that diagnostic. The one observed blueprint loaded from the installation is `/props/defaultwreckage/defaultwreckage_prop.bp` at zero-based ordinal 4940. The FAF packages supply the unit and projectile blueprints observed here. Do not author a second copy of those rules or assume one filename per registered unit. Changes to the ruleset can affect definitions of objects no player builds.

`RRuleGameRulesImpl::UpdateChecksum` in `src/moho/sim/RRuleGameRules.cpp` includes the named footprints, the ordinal count, each identifier and reflected blueprint value in order, and the sizes of the unit, projectile, prop and mesh tables. The native runner must calculate these values. A test harness compares only the resulting records. Do not replace, override, or inject them.

The [samples](fixtures/T01/samples.tsv) separate the native simulation checksum at beats 0, 50, 100 and 150 from the per-beat published-state digest. A dash means no scheduled simulation sample. The [view table](fixtures/T01/view.tsv) gives the separate army 0 observation at each beat, including the published tick. Hash each unmodified UTF-8 line between the metadata and terminal objects with SHA-256. Exclude line endings and preserve decimal formatting. Use the same build and observer options. The [stream](fixtures/T01/stream.json) contains no unit or factory issue opcode. A valid player-order test needs separate input. The [four reports](fixtures/T01/reports.tsv) identify the digests on disk. Neither a picture nor a matching observer view suffices to establish equivalence.

## Controlled omissions

[omissions.tsv](fixtures/T01/omissions.tsv) reports the full comparisons. The first ordinal difference is a row index. A dash in a difference field means no difference in the recorded span. The view column compares the 190 observation records after removing the path-bearing metadata and the final marker. All trials retained their end marker. Every row has `ended=false`.

1. `direct1` used the supplied initialization. `mounts1` used the nine overlay packages, followed by SCD archives in order `effects, env, loc_us, meshes, mods, objects, projectiles, props, skins, textures, units`, then the preferences directory and the four installation directories `movies, sounds, maps, fonts` at their corresponding virtual prefixes. Both runs agreed in every recorded lane.
2. `minimal1` dropped preferences, movies, sounds, fonts, and the archives `loc_us, mods, objects, skins`. It retained the map and the other seven SCD archives. Every recorded lane still agreed. The name identifies the trial and makes no claim of global minimality.
3. `without-<family>` drops just that archive from `minimal1`. Removing units changed all four checksums and all published-state digests. Removing the environment changed beats 0, 100 and 150 and nine state samples starting at beat 55. Removing effects changed beat 0 and 189 state samples. Removing meshes, projectiles or props changed beat 0 even where later observations agreed. Removing the texture archive gave no difference for this run.
4. `noarchives` retained the same overlay and original map with no SCD archives. It lost the wreckage ID and changed all four checksums and every published-state digest. The runner reported three mismatches. It did not check beat 0 against a recorded source.

A comparator must reject any missing or different comparable sample, including startup. Reject duplicate samples, a changed time base, an early end, or disjoint sample periods. A successful startup result can cover only the startup claim. In particular none of these rows establishes a completed match, a live peer exchange, or rights to distribute any input.
