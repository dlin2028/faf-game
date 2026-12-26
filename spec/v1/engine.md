# Engine contract

Resolve source paths below against the [pinned engine](https://github.com/Draiget/scfa-re/tree/3478e1617c8d20e97d5ec1789c58b70ebf759406). A host is a program linked to `scfa_sim`. It supplies the player, order, and display code omitted from the console runner. The engine owns launch serialization, the simulation thread, native entities, command delivery, path queries, time, network synchronization, checksums, and replay serialization. The game owns the independent Lua rules, authored assets, session choices, player controls, and display.

## Packaging

Build the Windows x64 target against the engine using its clang-cl toolchain and Ninja. Assemble a clean runtime tree by positive inclusion. Include only the named host, the game data path script, original content, client, applicable system runtime, and notices. Use no adjacent copy of `scfa`, `scfa-ui.nx2`, `scfa-lua.nx2`, embedded game archive, commercial resource, or user mod directory. Keep outputs and user preferences separate per run. Bundled compiler tools and an installed engine checkout are build inputs only.

Use absolute `/init` and `/prefs` and an isolated working directory. Set `/nofaflua`, `/notelemetry`, and `/nosound`. Do not use the desktop updater or its registration logic. The startup Lua environment receives `InitFileDir`. Its `path` contains one mount for the adjacent authored content at `/`. `hook` and `protocols` are empty. Missing files fail locally. Test a fresh VFS file trace against a known set, including missing lookups and any archive redirects.

Consult `src/CMakeLists.txt` under `scfa_sim` and `headless`, `src/moho/misc/StartupHelpers.cpp` under `CollectMountPointsFromLua` and `AppendEngineHookFolder`, and `src/moho/misc/ScfaLuaOverrides.cpp`. The desktop client's `CD3DDeviceResources::DevResInitResources` requires effects before drawing a frame. A separate display can use the simulation library without that asset dependency.

## Match model

| Structure | Required fields | Invariant |
| --- | --- | --- |
| Ruleset | independent ID, revision, allowed options, map catalog, unit catalog, observable dependencies | A given revision resolves each active ID once. |
| Map | ID, width, height, scenario path, terrain, starts, markers, playable rectangle, water, blockers | Every selected slot has one valid start. No implicit fallback. |
| Seat | one-based slot, army name, faction, owner ID for a human, name, team, color, brain kind | Occupied slots and human owners have an explicit mapping. An observer owns no units. |
| Match | ruleset, scenario, integer seed, ordered seats, settings, game mods, observers | Freeze at launch. A late change requires a new agreement. |
| Order | source, ordered entity IDs, command, queue mode, target, parameters | The command source comes from the driver. Resolve IDs against the current world. |
| Beat | engine beat, simulation tick, events, observable units, army states, results | The UI can interpolate. It cannot commit state or advance an army. |
| Recording | native header, ordered command stream, checksums, ending | Only the engine writes the native format. A viewer never edits the stream. |

Reject invalid IDs, duplicate slots, non-finite coordinates, unknown option values, unauthorized owners, missing dependencies, and unsupported revisions before use. A game chosen in the UI maps to fixed package-owned files. Do not execute paths, source text, or console commands supplied by a network client.

## Launch and resource sequence

1. Initialize the engine's common services, floating-point environment, file system, and rules infrastructure through the native runner. Use the same settings for recording and verification.
2. Assemble `GameOptions`, `GameMods`, one-based `PlayerOptions`, and `Observers`. `GameOptions.ScenarioFile` names a VFS scenario. Each occupied seat supplies `OwnerID`, `PlayerName`, `Human`, `Faction`, `Team`, `PlayerColor`, `StartSpot`, and `AIPersonality` where relevant.
3. Call `moho::BuildLaunchInfo` with the roster, local owner, seed, and game mode. This code loads `/lua/dataInit.lua` and the scenario in a shared data environment. The scenario exposes `ScenarioInfo.map` and `Configurations.standard.teams` with ordered `FFA` army names. Preserve the returned client indices, sources, army order, and map. The native single-player UI uses a separate `LaunchSinglePlayerSession` argument shape. Do not pass a lobby object to that function.
4. Build the client's native session and manager. Use the driver's own client readiness, command sources, and replay sink. Orderly startup must reach an active tick and publish the correct human army. A disconnected participant cannot silently become an AI.
5. The engine loads the terrain, runs `/lua/TerrainTypes.lua`, initializes the rules with `/lua/RuleInit.lua`, and creates the session state with `/lua/SessionInit.lua`. The rule VM registers identifiers, categories, meshes, unit and other referenced blueprints. Every registered unit must be instantiable in its own profile.
6. The simulation imports `/lua/simInit.lua` and `/lua/system/saveload.lua`. It makes the scenario and numbered army setups available before `SetupSession()`. It then constructs native armies, calls `OnCreateArmyBrain(index, brain, name, player)`, runs `BeginSession()`, and applies requested prebuilt units. Bind only required class methods. Imports are cached per Lua state and errors identify the missing module.
7. Submit native command records or typed Lua callbacks through the driver. Check callback ownership with the native command source. Publish visible state through native sync packets. The engine calls `ResetSyncTable()` after publishing. No display action can mutate simulation tables across threads.
8. On completion, publish the final result and allow the engine to close the recording. Classify termination without a result as aborted. An interrupted run cannot replace an earlier recording.

The contract follows `src/moho/net/LaunchInfoBuilder.cpp`, `src/moho/sim/WldScenarioInfo.cpp`, `CWldSessionLoaderImpl.cpp`, `RRuleGameRules.cpp`, `SimSyncData.inl`, `SimSetup.inl`, `SimTick.cpp`, `SimEntities.inl`, and `src/headless/ReplayRunner.cpp`.

## Terrain and entity files

A generated map starts with the native map signature and file version 2. The preview uses a bounded record with explicit payload size. The terrain version selects the reader layout. Supply dimensions, height scale, a grid of unsigned heights with one additional vertex on each axis, lighting, water, texturing, masks, terrain types, and props in reader order. Give every length and count the correct unit. Validate this by loading through `CWldMap::MapLoad` and `CWldTerrainResHeadless::Load`. A map preview proves no simulation behavior.

A physical unit needs a valid registered blueprint, category set, motion and collision data, army, script class, and any geometry the engine queries. Use generated model geometry and named attachment points where required. Keep cosmetic artwork independent of simulation transforms. Resolve a projectile, wreck, enhancement, or prop only when a reachable mechanic needs it. A missing dependency is a test failure.

## Presentation boundary

The local presentation reads a snapshot, preserves stable entity identifiers, and submits intentions. Accept only ordered frames from the current process and match. Do not reuse stale frames after restart. Apply fog and ownership on the simulation or host side before sending playable views. The UI can request a replay, but it cannot set the winner, the recorded time, or the balance. Bind any browser control endpoint to loopback. Restrict origins, paths, methods, sizes, and credentials. Do not accept arbitrary command lines, paths, remote URLs, or Lua.
