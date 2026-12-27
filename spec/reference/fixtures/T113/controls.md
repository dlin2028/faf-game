# T113. Clock and launch controls, 27 December 2026

Apply this supplement before the [actor cases](method.md). The
[T90 clock generator](../T90/clock/generate.mjs) targets sim-32 with
ten extra registrations. Keep the T113 roster and all 5,334 registrations
in the clock measurement on each actual edition.

1. For sim-33 then sim-34 run Relay Plain from the unmodified kit,
   using the standard [match writer](../../../../tools/match.mjs).
   Use two easy AIs with factions 1 and 3 on teams 2 and 3, seed 9821,
   defaults, speed 10 and cap 32. Keep this separate control for
   startup only. Then run the clock on sim-33 and sim-34.
2. Use the four T113 map files and the two local T113 human slots
   with seed 9821 and cap 32. Substitute only [clock.lua](../T90/clock/clock.lua),
   LF SHA-256 `932417748e81a8b520429880c2d56d6927a16f1521fd9b8a4fa2d6f01cd693a3`,
   for `/maps/actor_lab.v0001/actor_lab_script.lua`. Require
   [T90's 33 clock rows](../T90/clock/DESIGN.md), consecutive pulses
   at 6 through 18, nine starts and finishes, and wait 4 giving
   elapsed 3 at both starts. Check every role separately.
3. Freeze the tools, kits, command arguments, ordered mounts, scripts
   and cases before observation. Use separate local working, home,
   cache, vault, preferences and output directories per process.
   Hash each recording before and after every playback. Use the
   [T110 readers](../T110/method.md#admit-the-inputs) and [server](../../../reproduction/pins.json).
   Require the [ordered registrations](../T02/registry.tsv), live
   states, checks at 0 and actual command reports on each control.
   Compare views and later rows as in [T91](../T91/boundary.md).
4. Reject faults before applying any exception. Qualify only
   [T90's exact pre-begin warning](../T90/clock/DESIGN.md#fault-classification)
   with its matching traceback in the unrelated Relay Plain log
   on the same edition and role. Verify its position, signature
   and multiplicity. Keep the fault, first rejection and any new
   diagnostic separately. An expected sim-33 selector error in a
   test cannot excuse another fault.

Append `/init INIT /prefs PREFS /log LOG /nosound /notelemetry /nobugreport /nosteam --digests CHECKS --state-digests STATES` to every command.
Use the following order for both controls. Keep the first four roles
for every actor case. Add the last two for motion only.

| Role | Arguments before common options |
| --- | --- |
| Sampled server | `--match MATCH --out OUTPUT --speed 10 --stop-beat CAP` |
| Clean reader | `--replay RECORDING --focus -1 --blueprint-order ORDER --disk-trace TRACE --view-packets 0 VIEWS --view-packets-entries ENTRIES` |
| Sampled reader | Same as clean with sampled script |
| Selector observer | Same as sampled with the observer executable and `SCFA_QUERY_TSV` only here |
| Focused control | `--replay RECORDING --focus 0 --blueprint-order ORDER --disk-trace TRACE --keep-client-data` |
| Effect dump | Focused control plus `--view-bench BENCH --view-poses --view-effects --effect-dump PREFIX` |

Use identical scripts for all readers of a given control. The actor
cases alone omit observations in clean mode. Compare state digests
only at the same focus. Keep the two local human seats on source
zero. As in [T11](../T11/findings.md), retain the recording inspector's
diagnostics for shared local ownership. Examine authority independently.
