# Reconstruct an offline skirmish with victory enabled

The direct map trial used sandbox victory. A commander can die without ending such a game. Test the complete path from an independently constructed setup to a native result and subsequent inspection of its replay. Preserve that control, the previous [desktop](bootstrap.md), its original manifest and all earlier observations.

## Independent inputs

Use Node 24 or newer with built-in modules, [desktop.mjs](desktop.mjs) and its existing handoff files. Include [the custom skirmish contract](../changes/2026-12-26-custom-skirmish.md), [the observed launcher behavior](../reference/fixtures/P01/observations.md) and [the ordered settings](../reference/fixtures/T01/settings.json). The settings are UTF-8 with normalized LF and SHA-256 `38e8d506d40acb541c4d3f4c9836abb7e478ba03a26527ce54b17ad9af5e4034`. Use the original [field table](../atlas/fields.tsv) in index order and read no other data. Write a new implementation using this contract alone. Limit the route to independent installation, local skirmish, automatic test and replay. The separate graphical picker and the earlier PowerShell interface stay outside this reconstruction.

Produce `duel.mjs` beside the desktop module. Implement these commands with positional arguments, no shell evaluation and no flags taken from the user. Brackets show an optional suffix.

```text
node duel.mjs install GENERATED BIN PACKAGES NEW
node duel.mjs check TREE
node duel.mjs play TREE SESSION FIELD ROSTER [SEED [RULES]]
node duel.mjs control TREE SESSION
node duel.mjs inspect TREE SESSION RECORDING
node duel.mjs watch TREE SESSION RECORDING
```

Build a separate tree. Reuse the desktop install function with the unchanged base manifest in an exclusive temporary sibling. Before publishing, create exactly one additional generated file at `content/field/session.lua`. Write a new sorted manifest for this staged tree only. Use revision `reproduction-sim-24-duel-1` and source `reproduction`, reference `spec/reproduction/duel.md` and the same new revision for the single new record. Preserve every base record. Serialize as the desktop does. Pin the first complete generated module and resulting manifest by size and SHA-256 in tests. Verify all 6,468 members before publication and before and after each run using the corresponding manifest. Reject a base-only install, a changed file, an overlapping or occupied destination, wrong spelling, link or unexpected extra file under the same [usage rules](session-cwd.md). Leave installed trees and sources intact. No command upgrades an existing installation.

## Launcher interface

Use the exact encodings, inputs, typed options, default indexes, editable set, checks, slot meanings and player order in the [skirmish contract](../changes/2026-12-26-custom-skirmish.md). Roster fields address declared slots. Each number N in the field order denotes `ARMY_N`. Resolve terrain by replacing the final `_scenario.lua` of the scenario path with `.scmap`. Give each AI the name CPU followed by its decimal slot, without zero padding. Use only the literal executable and fixed command from the contract. Supply `/con` and `/fieldsetup` as separate switches each with one argument. Omit `/map`, `/seed` and `/faction` entirely. Omission of SEED means engine choice. No explicit zero or empty rule argument. Use a hidden control only for the fixed test. Use ordinary visible play for user requests. Preserve the desktop working directory, profile isolation, input and output identity checks, hidden mode, timeout and failure reporting. Return the new manifest digest on check and make pure planning and encoding functions testable without starting the game.

Generate a deterministic Lua user module, UTF-8 LF, with static tables derived from the authenticated handoff. Use the engine's dialect with one-based dense tables, `table.getn`, `string.sub`, `tonumber`, `assert` and a global `function Start()`. `GetCommandLineArg('/fieldsetup', 1)` returns an array whose first value is the data string. Check its entire grammar before conversion. Repeat validation in the user state even if the outer program accepted the data. Obtain the allowed `ScenarioInfo` via `import(path).ScenarioInfo`, check its `map` and `Configurations.standard.teams[1].armies` against the trusted field table. Make a single `LaunchSinglePlayerSession` call as specified. No supplied text becomes code, a filename or an additional command. No simulation code or input playback inside the module.

## Test and acceptance

Use Relay Plain, seed 173, roster `human:1:1,rush:1:1`, all 33 defaults, notably Victory demoralization and cheats disabled. Keep the existing finish control's [order file](../reference/fixtures/L02/finish.steps), view and tick ceiling. Verify all 61 scenario bindings, declared orders, the sparse four-seat and reversed eight-seat examples, AI keys, all option values including fixed defaults, invalid and adversarial strings, explicit versus implicit seed, and both player and control plans in independent unit tests. Test installation failure and inspection paths without replacing prior sessions or launching an executable.

Measure actual exit status, input identity, header with options and seed, both players and teams, orders, successful results, final advance and terminal record, and every scheduled synchronization check with an independent reader. Persist discrepancies including warnings, setup changes and missing reports. Treat a control's exit, commander death, end of stream and completed victory as distinct observations. Do not require one to imply any other. An earlier base reader should also be tried against the new recording to isolate whether the extra user module is needed for playback. Limit claims to what was measured.
