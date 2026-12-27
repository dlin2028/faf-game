# L38. Does energy depletion reproduce the live alert failure?

The [L30 host](../L30/textures.tsv) reported a UEF lookup failure and
a short-name load failure. Neither [T93](../T93/README.md) nor
[L31](../L31/findings.md) established a provider for the alert.
Compare an idle human with the same human paying for one shield.
Measure the economy, desktop diagnostics and file access separately.

## Private desktop setup

Use verified [sim-33](../../../reproduction/sim-33.md) and the
[pinned runtime](../../runtime-inputs.tsv). Check all inputs before
and after use. Run the [D08 observer](../D08/README.md) in its own
directory with the 181 unchanged engine dependencies. Its SHA-256 is
`4c0590a7e34efcbaa350915e6a5b37fcb9b7fe51091d0bc3b7f9be538d4af6ce`.
The diagnostic contains the filename `desktop-access.txt`.
Require a new trace with that name inside its private working
area. Do not assume its location or successful activation from
that string. Use the ordinary `main_x64.exe` separately.

Follow [L35](../L35/method.md) for fresh child profiles, vault,
cache, preferences, logs and endpoint checks. Use one hidden desktop
at a time. Cap the owned process at 8 GiB of private memory and
240 seconds. Use `/nolauncher /profile West
/windowed 1280 800 /d3d12 /nosound /nomovie /notelemetry /nobugreport
/nosteam`. Stop on a launcher page, unexpected socket, foreign
process, unlisted provider or changed input. No controller, network
play, service, original files, frame capture or installation changes.

1. Keep the nine packages and authored content in order. In a private
   init add one diagnostic root at `/` with unique paths only.
   Follow [T22](../T22/findings.md#reproduce-the-synthetic-inputs).
   Copy the [Relay Plain](../../scenario-duel.json) terrain and save
   unchanged under `/maps/relay_alert.v0001/`. Use `relay_alert` in
   place of `relay_plain` in filenames and descriptor paths. Name it
   `Relay Alert`. Pin the terrain, save, descriptor, script, init and
   launch module for each case.
2. Use [P01](../P01/README.md) with a fixed private
   `/con "LUA import('/field/alert.lua').Start()"` and a new
   `/savereplay` file. Call `LaunchSinglePlayerSession` once with
   the new scenario, `RandomSeed=173`, recording on, empty mods and all
   [T01 defaults](../T01/settings.json) plus `ScenarioFile`.
   Keep both slots in the descriptor. Fill only ARMY_1 with West,
   human, UEF, team 2, ready, noncivilian, empty AI personality,
   start and both colors 1. The packaged chooser requires an AI.
   Leave it unchanged. Issue no orders.

## Live comparison

Run the D08 idle control first, then the D08 shield case.
Change only the scenario script's creation flag. Keep `OnPopulate` and
`InitializeArmies`. Sample tick 0 in `OnStart`, then once per
distinct `GetGameTick()` through 650 inclusive in a forked thread. Use the
[T65 loop](../T65/build.lua) with `WaitTicks(1)`. Reject missing,
repeated or relabeled ticks. Log completion and use `/exitattick 700`.
Preserve a premature result or failed start as an incomplete attempt.

If default victory ends the idle control early, repeat the experiment
in fresh directories with only `Victory` changed to `sandbox`.
This follows [the earlier solo protocol](../T06/build-inputs.mjs).
Label the new setup separately. If the session cannot initialize or
the sampling script fails, diagnose the script and start a fresh
control. Never join observations from different inputs. If D08
cannot provide a trace, keep its failure and run the ordinary
pair independently.

At tick 100 before sampling, use [T62](../T62/sample.lua) to create
one `ueb4202` for army 1 at X 72.5, Z 128.5, surface height, zero
rotation. At 500 call `Destroy` on that actor before sampling.
Mark both actions. Verify the initial commander, no extra units,
and the completed land shield at the requested position only on
ticks 100 through 499. The control takes the same samples without
either action.

Log the tick, focus, actors, shield demand per second and
`GetArmyBrain(1)` values for energy stored, income, requested and
actual usage. Preserve mass stored and usage as controls. Native
focus 0 is [Lua focus 1](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaGetters.cpp#L1801-L1819).
Compare both prefixes through tick 99. Require positive energy at
99 in both runs and throughout the rest of the control. In the shield
case require excess demand and falling energy after creation, a measured
zero before removal and a rise after removal. Exclude startup zeros.
Report first and last zero, any cycling, the minimum and the final
store. [T65](../T65/findings.md) saw delayed usage changes. A unit
rate alone cannot prove depletion. Full refill is unnecessary.

## Distinguish the failure from a successful read

Check all severities and preserve every warning and fault. Match the
exact DEBUG lookup for `/textures/ui/uef/game/resource-panel/alert-energy-panel_bmp.dds`
followed by the INFO load failure for `/game/resource-panel/alert-energy-panel_bmp.dds`.
Count pairs and unpaired events separately. Bound each by neighboring
sample lines in the main log. A pair during the draw, absent in the
idle run, reproduces the diagnostic even if every stat fails. Report
whether the pair preceded zero. Do not assign a precise simulation
tick to a UI event.

On complete D08 traces verify actual mounts, diagnostic scripts,
terrain, save and the UEF `resources_panel_bmp.dds` as a positive
control. Group exact and alternate skin paths by provider. Count
successful stats, opens, reads and mappings separately. Preserve
failed probes when available. Only an open, read or mapping establishes
data access. Buffered trace order cannot date a call. A successful
fallback, stat alone, quiet log or absent trace row cannot identify
a missing provider. Preserve unrelated failures separately.

Repeat both live cases with the ordinary desktop. Inspect each closed
[recording](../../replay.md) with the local Advance-at-EOF reader
and check the single West source, setup, 3840 fixes, commands and
scheduled reports. Keep the two-player skirmish validator intact.
Replay each intact file with `/replay` on the ordinary desktop using
its own diagnostic field, without the startup command or recorder.
Use `/exitattick 675` for playback. Compare economy rows through 650, separating focus from resource
values. Preserve any headless or playback-only diagnostics.
Report playback focus, diagnostics, [helper](../L32/findings.md)
output, mismatches, exit status and file hashes separately.
Require an independent recount. Preserve incomplete comparisons.

This test cannot establish the L30 cause, a replacement path,
dimensions, appearance, victory, network isolation or service access.
Keep raw artifacts private under the [evidence rules](../../rights.md).
