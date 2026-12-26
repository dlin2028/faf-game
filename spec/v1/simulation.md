# Simulation requirements

## State and execution

The input to a match is the frozen launch table, resolved content, seed, and ordered stream of commands from authorized sources. Use the engine's simulation tick and random stream. A nominal second is ten simulation ticks. Pause and wall-clock changes must not change a decision given identical commands at identical ticks. Distinguish a driver beat from a simulation tick, especially across pauses.

Preserve native registration order, including references to hidden units and abilities that an eligible command can reach. Preserve numeric precision, rounding, tie breaks, integer and string ID conversions, and order of creation, dispatch, damage, death, and garbage collection where observable. Use ordered arrays for choices with observable order. Never derive a decision from unordered host collections, time of day, rendering, focus army, audio, preferences, or previous game state.

A session goes through configuration, loading, readiness, play, resolution, and completion. An error or an interrupted match ends in a separate state. A stopped or incomplete trace has no inferred winner. A replay cannot accept new player commands.

## Maps and factions

For each candidate in [the inventory](inventory.md) verify the lobby-visible configurations, scenario and map paths, start permutations, orientation, water and shore levels, pathing and line of sight, slope and build rules, movement costs, resource positions and yield, blockers, props, reclaim, special triggers, and actual allowed player counts. Rectangular maps require distinct bounds on each axis. Test corner coordinates, waterline equality, negative positions, a blocked destination, and adjacent occupancy. Equal dimensions alone establish no terrain parity.

Resolve the four base faction slots and any random selection against the pinned reference. Random choice must occur at the same point in the launch or simulation, use the same eligibility, and consume the same random values. For each faction enumerate initial units, structures, production graph, upgrades, captured production, restrictions, conditional and spawned units. Distinguish buildable, script-only, projectile, prop, and unreachable objects. Unknown reachability stays open.

A reference unit needs a machine ID, eligible creators and prerequisites, costs, build effects, cap usage, armor and damage responses, footprint, collision shapes, bone transforms, movement layers, turn and acceleration limits, pathing, targeting priorities, sensors, storage, abilities, weapon timings, projectile arcs, wreck behavior, and script events that affect the simulation. Test changes of owner and destruction in every intermediate state that can affect other units. No approximate or default unit may stand in for a missing reference unit.

## Orders

The table enumerates native type values at the pinned revision. They come from `src/moho/command/SSTICommandIssueData.h`. Type zero is a sentinel. Test each reachable action with one valid subject, a mixed selection, a stale target, a foreign subject, and an incompatible layer. For each available queue operation, compare execution order, cancellation, and the remaining queue. Do not infer availability from an enum.

| Hex code | Action, in ascending code order | Discriminating test |
| --- | --- | --- |
| 01, 02, 03, 04 | Stop, Move, Dive, FormMove | Interrupt a turn, cross a shoreline, verify formation spacing and blocked movement. |
| 05, 06 | BuildSiloTactical, BuildSiloNuke | Stall and resume at the ammunition cap. |
| 07, 08, 09 | BuildFactory, BuildMobile, BuildAssist | Compare placement, build progress, cancellation, refund, factory exits and assists. |
| 0A, 0B | Attack, FormAttack | Follow a moving target until vision loss and compare each shot. |
| 0C, 0D, 0E | Nuke, Tactical, Teleport | Check strategic ammunition, interception, charge costs, target and interruption. |
| 0F, 10, 11, 12 | Guard, Patrol, Ferry, FormPatrol | Change the guarded unit's orders and interrupt a route with cargo. |
| 13, 14, 15 | Reclaim, Repair, Capture | Race reclaim against destruction, repair against damage, and capture against owner defeat. |
| 16, 17, 18, 19, 1A | TransportLoadUnits, TransportReverseLoadUnits, TransportUnloadUnits, TransportUnloadSpecificUnits, DetachFromTransport | Vary capacity, attachment order, blocked unload and carrier loss. |
| 1B, 1C, 1D | Upgrade, Script, AssistCommander | Preserve legal progress, charge, attachment state, and callback authority. |
| 1E, 1F, 20, 21 | KillSelf, DestroySelf, Sacrifice, Pause | Check cancellation, resource effects, delayed death, and pause versus game pause. |
| 22, 23, 24, 25 | OverCharge, AggressiveMove, FormAggressiveMove, AssistMove | Compare energy threshold, acquisition order, pursuit and return to route. |
| 26, 27 | SpecialAction, Dock | Exercise the actual unit-specific ability and docking-slot contention. |

Also check non-unit records in the command stream. Include source assignment, queue edits, rally points, repeat, toggles, fire and movement policy, enhancements, pause and speed votes, sharing, alliances, gifts, restrictions, surrender, player departure, and registered simulation callbacks when observed. Validate owner authority on the engine source for every affected army. A selected entity or an army number supplied in a message conveys no authority of its own.

## Economy, combat, and visibility

For mass and energy, record income, spending, storage, overflow, sharing, build demand, maintenance priority, stall state, adjacency effects, salvage, repair, capture, transfer, and production per tick. Compare the exact tick a partially built object changes occupancy, ownership, capabilities, or production. Cover paired stalls and a stall cleared mid-build. Enforce unit caps before granting finished output. A canceled job cannot later produce a unit.

Compare target selection, firing arcs, reload, salvo ordering, recoil delay, tracking, collision and impact points, damage class, shields, veterancy, regeneration, overkill, area effects, friendly fire, wreck generation and chain explosions where relevant. Simultaneous eliminations must preserve draw behavior. Units below water and in cargo require explicit cases.

Run observation tests for explored and unexplored terrain, direct vision, radar, sonar, stealth, cloak, shared intel, blips, remembered locations, and spectator focus. The viewer may not learn a current enemy location from a stale contact. Compare simulation state independently of presentation. A visible snapshot is insufficient to claim hidden-state parity.

## Computer opponents and settings

Enumerate the opponent menu and all personality or multiplier variants for each reference revision. For each seed compare starting orders, expansion, targeting, path selection, retreat, build queues, upgrade choices, assistance, attack timing, defeat, and CPU-slot interaction with human departures. No unspecified fallback to an easier opponent.

Construct the reference settings matrix from the active lobby, including defaults and legal combinations. Cover seat counts through each map's actual maximum, team and free-for-all assignments, observers, closed and empty slots, spawn modes, game speed, victory conditions, fog, no-rush periods, unit cap, prebuilt units, civilian behavior, restrictions, economic modifiers, sharing, disconnection, timeout, and permitted cheats. Match encoded types, default omission, random resolution, and mutual exclusions. An unobserved setting has no inferred value. Cover interaction cases as well as individual values.

Pairwise samples identify problems early. They do not establish exhaustive compatibility. For every independent profile, list deviations explicitly. Resolve a missing rule with a versioned behavioral experiment before marking the corresponding target row implemented.
