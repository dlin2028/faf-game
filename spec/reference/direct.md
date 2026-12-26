# Play Relay Plain on the Windows desktop

This source review covers scfa-re `3478e1617c8d20e97d5ec1789c58b70ebf759406` and the FAF 3840 provider specification. Engine references start at `src/moho/` unless qualified. The client was not run.

## Direct play

The client can launch a skirmish directly. **The companion decides which seats to fill.** The native dispatch reads no AI selection switch. Verify the opponent, personality, and victory condition in the resulting match.

Example arguments for the staged `bin\main_x64.exe` in an isolated Windows account follow. Use a fresh writable run directory and a unique preferences basename for every process.

```text
/init "C:\Relay\init.lua" /map /maps/relay_plain.v0001/relay_plain_scenario.lua /profile West /prefs Relay01.prefs /cachedir "C:\Run01\cache" /log "C:\Run01\play.log" /savereplay "C:\Run01\duel.scfareplay" /windowed 1280 800 /d3d12 /nosound /nomovie /notelemetry /nobugreport /nosteam
```

* `misc/StartupHelpers.cpp` functions `CFG_GetArgOption` and `FindMapScenario` accept the slash-prefixed argument unchanged. A bare token repeats the folder name in the filename, which breaks this versioned folder.
* `app/CScApp.cpp` runs `userInit.lua` before profile selection in `CScApp::Init`. `app/StartupClientHelpers.cpp` function `USER_SetCurrentProfile` selects West or calls `/lua/user/prefs.lua` function `CreateProfile`. This needs no preexisting profile. It can create a disposable one. Omitting `/profile` skips this selection step.
* `InitializeSessionFromCommandLine` dispatches the map before host or join. A build without server mode can do this earlier in `StartCommandLineSessionEarly`. `/noearlysession` defers it. `app/StartupClientHelpers.cpp` calls `/lua/SinglePlayerLaunch.lua` function `StartCommandLineSession(path, false)` in the user state. A normal return counts as success, even without a session. A failed invocation can return to the front end.
* `ai/CAiBrainLuaGetters.cpp` function `cfunc_CAiBrainIsOpponentAIRunningL` checks `/noai` and `AI_RunOpponentAI`. The latter defaults to true in `sim/SimDebugCommandRegistrations.cpp`. This allows an assigned AI to run. It cannot create a seat. Omit `/noai` and `/exitattick` for interactive play.

## Explicit local duel

If the default roster is unsuitable, use the retained local skirmish lobby or an independent user-Lua module that calls the global `LaunchSinglePlayerSession` once while the world is inactive. Preserve the companion, rules, and scenario callbacks. The map descriptor declares available armies only.

Invoke an authored module from the idle front end with the `LUA` console command. A proposed startup trial uses `/con "LUA import('/relay/duel.lua').Start()"` in place of `/map` and its value. This requires a new module. `app/CScApp.cpp` function `RunCommandLinePrologue` executes the command before route selection. The default splash or front end still runs. Test that transition for interference. `console/ClientConCommands.cpp` function `CON_LUA` targets the user state. `UI_Lua` needs a bound UI state.

The single table accepted by `misc/SessionStartup.cpp` functions `cfunc_LaunchSinglePlayerSessionL` and `WLD_SetupSessionInfo` has these fields.

* Set `playerName` to West, `createReplay` to true, `scenarioMods` to an empty table for no mods, and `RandomSeed` to 173. An absent seed uses elapsed cycles. `/savereplay` names the destination only when the session records.
* Supply the loaded `scenarioInfo` with its terrain `map`, save, script, configuration, and `Options`. Include the virtual `ScenarioFile` and agreed option values from `spec/reference/settings.md` and `scenario-duel.json`. Use `demoralization` for commander victory.
* Make `teamInfo` a dense one-based array of full seat records. Include `ArmyName`, `PlayerName`, boolean `Human`, numeric `Faction` and `Team`, and `AIPersonality`. Use `Civilian=false`, with `StartSpot`, `ArmyColor`, and `PlayerColor` equal to the slot. Seat 1 is ARMY_1, West, human, faction 1, team 2, empty personality. Seat 2 is ARMY_2, East, computer, faction 3, team 3, `adaptive`.

`SetupSinglePlayerCommandSourceLane` gives source 0 to **both** armies. `sim/CWldSessionCore.cpp` constructor `CWldSession` starts with focus 0. `sim/CArmyImpl.cpp` constructor `CArmyImpl` reads the human flag and personality. The peer fixture uses `net/LaunchInfoBuilder.cpp` function `BuildLaunchInfo`, owner 421, and no source for East. Evaluate those routes separately.

## Isolation, capture, and lobby tests

* Use an offline disposable Windows account or VM with no other installation, vault, profile, or credentials. Stage only the declared dependencies and independent content. Leave `bin\..\Installed.Prefs` absent. Set child-only `LOCALAPPDATA` and `SCFA_ONLINE_VAULT` to fresh separate directories. `src/update/FafServers.cpp` function `GameDataFolder` can migrate existing online data. `app/LauncherLibrary.cpp` functions `VaultFolder` and `LIBRARY_MountFetchedMaps` resolve external folders. `/cachedir` redirects only the app cache. `USER_LoadPreferences` and `USER_EnsureDocumentDirectories` resolve Windows shell folders independently.
* For a bounded diagnostic, create an empty frames folder. Set child-only `SCFA_GAL_DUMP_DIR` to its absolute path and `SCFA_GAL_DUMP_MS=1500`. Confirm D3D12 in the log and inspect `d3d12_000000.bmp` and later frames. See `docs/RENDERER_BACKENDS.md` and `src/scfa/gal/backends/d3d12/DeviceD3D12.cpp` function `DumpBackBufferIfDue`. For one frame during play, use console command `dump_Frame C:\Run01\frames`. See `app/FrameDumpCommands.cpp` function `DUMP_Frame` and `app/WRenViewport.cpp` function `REN_MaybeDumpFrame`.
* For a local host against AI, remove the map switch and its value. Use the front end to open skirmish, select Relay Plain, keep West in slot 1, and assign the opposing AI in slot 2. Verify the map picker, ready state, launch, and return to results. This requires functioning lobby assets.
* For an isolated two-client test, set `SCFA_NET_LOCAL_ADDRESS=127.0.0.1` in both children. Replace the map switch with `/hostgame UDP 16112 West Relay /maps/relay_plain.v0001/relay_plain_scenario.lua` or `/joingame UDP 127.0.0.1:16112 East`. Use distinct profiles and run paths. Verify the actual bindings, seat changes, launch, and results. `ui/IUIManager.cpp` functions `UI_StartHostLobbyUI` and `UI_StartJoinLobbyUI` pass arguments to the retained UI. `net/Common.cpp` functions `NET_ProtocolFromString` and `NET_TestLocalAddress` support UDP and loopback. Companion acceptance remains untested. For the separate adapter route use only the approved local procedure in `spec/reference/fixtures/L01/adapter.md`.

Check the actual replay header against `spec/reference/replay.md` for terrain, options, seed, sources, and seats. Verify that West can select, move, and build, East acts autonomously, and a natural result appears. A tick limit, screenshot, or occupied lobby alone proves none of those outcomes. Exclude public services, original content, preexisting profiles, code or package patches, and claims of retail compatibility.
