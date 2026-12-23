# High Plain battle contract

[Acceptance and scope](highplain.md) apply. This is an original scripted operations scenario for sixteen native armies. The scenario owns commanders’ plans, purchasing, timed construction, weapons, field intelligence and the victory condition. The engine owns unit identity, movement, physical space, resources, health, game time, network orders, recording and checks. Use the same map on both sides. No installed hooks, sim overrides, avatar puppets, commands injected from a recording, shared state database or outcome by time limit.

## Match

Select `/maps/highplain/highplain_scenario.lua` and fixed starts. Select the sandbox victory option so the scenario ends play after the final command unit falls. Omit built-in opponents. Use scenario-controlled seats with `Human=false, Civilian=true` and no personality for seats 3 through 16, then establish the two alliances explicitly. The first two seats use `Human=true`, UIDs 101 and 102. Use faction 1 for each, team 2 and color 1 on the west and team 3 and color 2 on the east. Use `MatchSeed` and `GameOptions.HighPlainSeed` equal, with integral seed in 1..999999. Default 436. `GameOptions.HighPlainPilots` is `duel`, `solo` or `bots`. In that order automate neither, East only or both live armies. Computer seats always get their own generals. Set a unit cap of 500. The scenario can impose a smaller force limit for performance.

Create live armies after initial resource setup, no earlier than tick 4. Use the native `CreateUnitHPR`, command, alliance, health and economy APIs. Allow engineers to take deposits and erect bases. Every base should have an opening force, commander, builders, income and access to land and air production. Charge both resources and construction time. Allow multiple operating factories. Provide queues, reclamation or capture of cleared sites, upgrades, defensive structures, reinforcement and a way to reverse a losing battle. Fund armies through the native economy. No zero-cost waves, invulnerable commanders, timed destruction, or winner chosen in advance.

### Field roster

These are the case-insensitive engine IDs needed for the mission. The numbers are the mission role codes for orders, telemetry and the client. Use original models, effects and names. Choose intelligible weapon ranges in world units and time in simulation ticks, ten per second.

| Code | Role | Engine ID |
|---|---|---|
| 1 | Commander | uel0001 |
| 2 | Engineer | uel0105 |
| 3 | Scout | uel0101 |
| 4 | Tank | uel0201 |
| 5 | Heavy tank | uel0202 |
| 6 | Artillery | uel0103 |
| 7 | Air defense | uel0104 |
| 8 | Recon plane | uea0101 |
| 9 | Interceptor | uea0102 |
| 10 | Bomber | uea0103 |
| 11 | Gunship | uea0203 |
| 12 | Land factory | ueb0101 |
| 13 | Air factory | ueb0102 |
| 14 | Generator | ueb1101 |
| 15 | Extractor | ueb1103 |
| 16 | Battery | ueb2101 |

The scenario uses long-range batteries, radar-guided strikes and air cover. Assign hold fire to the ordinary weapons while scenario weapons are active on both peers. Resolve fire using position, type, reach, line of battle, cooldown, flight time and area damage. Apply damage to native health, destroy dead units, remove emptied armies, then check living commanders to determine victory. Report shots and impacts for the client. Aircraft must fly and have distinct roles, targets and counters. Enemy bases are legitimate objectives. Use sight and scouting for tactical targeting.

## Orders

Enable a private headless input service for this one map on both clients. Use the built-in lockstep transport and replay commands. Accept no Lua source from clients. The datagram used only on the local computer is little-endian `<IIIffI` followed by an array of unsigned 32-bit entity IDs. The header gives op, ID count, target ID (0xffffffff for absent), x, z, option. Allow 0..128 IDs. Zero is a valid unit ID. Supply `SWITCHYARD_FD` and set `SWITCHYARD_HIGHPLAIN` equal to the absolute `--live-match` path. Limit movement to the map.

The first three operations are native replacement commands. The remainder use the recorded `HighPlainOrder` callback, delivered to the new map's `highplain_orders.lua` function `DoCallback(name, args, selectedUnits)`. The args table contains op, x, z, target (-1 for absent) and option. The selected list is empty or nil for global operations. Verify the one-based command source with GetCurrentCommandSource and every supplied unit with GetArmy. No access to other armies, arbitrary code or other callbacks. Ship this input feature separately from gameplay scripts. Keep all existing engine actions intact.

| Op | Action | Arguments |
|---|---|---|
| 0 | Move | selection, x, z |
| 1 | Stop | selection |
| 2 | Patrol | selection, x, z |
| 3 | Advance and engage | selection, x, z and optional target |
| 4 | Construct | commander or engineer, x, z, option 12..16 |
| 5 | Train one or research | factory, option 2..7 on land or 8..11 in air, or commander, option 17 for tier 2 or 18 for tier 3 |
| 6 | Rally | factory, x, z |
| 7 | Automation | no selection, option 0 manual or 1 automatic |
| 8 | Guard | selection and friendly target |

## Measurement

Both sides emit the same scenario telemetry. Use a tick-prefixed plain text protocol with space-separated tokens through LOG. Emit a complete visible battlefield every ten ticks at minimum. Keep raw logs personal. The browser should show both teams for a bot replay or bot spectator. Give each player local tactical sight of enemies and the whole allied side in human play. Keep camera, UI and network receipt time out of simulation decisions.

Every victory requires evidence of sixteen actual armies participating, factories producing and resources spent, flight, enemy damage and casualties, normal game over, identical per-tick native digests, identical scenario state reports, zero engine desyncs and reproduction of the result from both recordings. Record the role and engine changes, map, exact seed and player input evidence. Treat timeouts, missing records, script faults, repeated beats, mismatches, crashes and disconnections as failures.
