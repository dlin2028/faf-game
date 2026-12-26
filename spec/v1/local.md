# Local playable profile

The name of the independent test game is **Signal Divide**. Its content identifier is `signal-divide-1`. These choices exercise the multiplayer interfaces with independently authored content. Neither the balance, layouts, nor local AI constitute observations of the reference game. No local identifier maps to a missing retail asset. Never advertise this ruleset to unmodified clients as stock content.

## Setup

Start with a two-army skirmish against a computer. Offer four independent faction variants, map, number of seats, difficulty, starting economy, victory, fog, unit cap, and seed. Expose a choice only when the game implements it. Provide a clear way to return to setup, replay a completed match, and start another without retaining old state.

| Field | Type and domain | Default |
| --- | --- | --- |
| `map` | Package key `basin`, `ridge`, or `delta` | `basin` |
| `players` | Integer from 2 through 8, restricted by available starts | 2 |
| `faction` | One-based index into Helix, Forge, Drift, Vale | 1 |
| `difficulty` | `easy`, `normal`, `hard` | `normal` |
| `seed` | Integer 1 through 16,777,215 | 104729 |
| `cap` | 50, 100, 250, or 500 per army | 100 |
| `victory` | `commander` or `annihilation` | `commander` |
| `fog` | Boolean | true |
| `prebuilt` | Boolean | true |
| `teams` | `ffa` or `pairs`. Alternating seats belong to opposite sides in pairs mode. | `ffa` |

A live local session has one human owner in slot one and computer brains in the remaining seats unless a second local peer is attached. Assign remaining factions by rotating through the four slots. Human source IDs come from the engine. The seed freezes the initial random stream for AI choices and tie breaks. Observers do not participate in decisions. No user-provided script, command history, or installed game content enters setup.

## World

Use a 256 by 256 world with coordinates `x,z` and north at the top. Use an original terrain and resource arrangement for each map. Basin is open with a shallow central depression. Ridge has raised bands with traversable passes. Delta has shallow water separated by land crossings. The same generated elevations, traversability and starts feed the engine and the preview. Pair opposite starts first. Keep start areas clear. Make resources, water, impassable terrain, sight and valid placement distinguishable. The starting camera frames the player's commander and production area.

The unit catalog uses stable lower-case keys for commander, engineer, scout, tank, artillery, factory, extractor, generator, and turret. The commander and engineer construct buildings and can repair. A factory produces mobile units. Scouts have long vision. Tanks fight at short range. Artillery exchanges durability for range and a longer reload. A turret defends a fixed area. Give each faction a different specialty in mobility, durability, range, or production. Every blueprint specifies cost, construction time, maximum health, footprint, motion, sight, and combat where applicable. Send this catalog to the UI for costs, labels, icons, and details. Keep one source of balance values.

The commander supplies baseline mass and energy. Extractors need an unoccupied deposit. Generators add energy. Both resources have bounded storage. Starting armies are symmetric before faction modifiers. Prebuilt starts include a factory and economy. Spent resources have a visible effect on construction. Reject an unaffordable or illegal job without losing resources. Queued jobs must obey a cap and report progress. Clear a destroyed subject's orders. A dead or captured target cannot authorize an unrelated order.

Use native armies, physical units, terrain, movement, and recorded command sources. The simulation makes production, AI, combat, and victory decisions. Evaluate target eligibility by alliance, visibility, health, range, and ability. Use stable creation order to break ties. Damage precedes the resolution of that tick's winner. For commander victory, a side loses an army when its commander dies. For annihilation, it loses the army when no qualifying units remain. Surrender removes only the issuing army. If no side survives, record a draw. Mark the losing armies out, publish `Sync.GameEnded` and the result, and close the session via the native engine.

## Play and input

Use a full-window strategic view with a status bar, map, minimap, selection details, order controls, and explicit build costs. Show current and maximum resources, income, current and maximum unit counts, and match time. Use silhouettes and labels as well as color. Reserve a consistent direction for friendly and hostile accents. Keep terrain readable at strategic and close zooms. Provide hover information, keyboard focus, and a visible reason for rejection.

* Left-click selects, drag selects a group, and Shift modifies the selection or queues an order. An empty click clears it.
* Right-click terrain to move, an enemy to attack, or a damaged ally to repair when eligible. Display the destination and queued orders. Support explicit stop, patrol, attack-move, guard, build, and production actions.
* Let the player pan, zoom around the pointer, and navigate by minimap. Provide a shortcut to center the commander. Escape cancels placement before opening the pause menu.
* Make pause, resume, restart, surrender, and return to setup explicit. Require a deliberate surrender. A replay accepts camera and transport controls only.
* Computer players collect resources, build reinforcements, acquire targets, move, attack, and can end the match against an idle player. Vary their planning and attack cadence by difficulty. Use the same resource, ownership, fog, and cap rules as humans.

## Local client contract

The client uses a loopback service for transport and display. Any browser app receives a fresh local session capability. A local request must pass the host, origin, and capability checks before it can change a game. Exchange structured data only. Restrict the HTTP server to package assets and bounded replay operations. A launcher opens the local page and owns the child's lifetime. Separate each run's log, preferences, trace, and recording.

| Interface | Shape |
| --- | --- |
| Catalog | `{maps, factions, units, defaults}`. Maps have `id, name, size, starts, deposits` and terrain data. Units are keyed by type with `name, hp, mass, energy, time, speed, sight, range, damage, reload, radius, builds`. |
| Start | A validated setup object using the fields above. Return a new opaque match ID. |
| Snapshot | `{tick, army, winner, armies, units, effects}`. Tick is simulation time. Local army and all seats are one-based. Winner is null in play, zero for draw, or a surviving army index. |
| Army | `{id, faction, team, mass, energy, massRate, energyRate, massCap, energyCap, count, cap, alive}`. Only the player may see its private economy during play. |
| Unit | `{id, army, kind, x, z, hp, maxHp, order, tx, tz, target, progress, queue}`. ID is an opaque decimal string. Progress uses 0 through 1. A queue is an array of pending types. Unknown targets have no visible detail. |
| Effect | An ephemeral line or impact with `kind, x, z, tx, tz, army`. It has no authority. |
| Input | `{action, ids, x?, z?, target?, kind?, append?}`. Supported actions are `move, attack, stop, patrol, aggressive, guard, repair, build, produce, surrender`. The service alone sets the sender. |
| Lifecycle | `starting, playing, paused, completed, aborted, failed`. Return a diagnostic on errors. Match ID must accompany mutable requests. Discard earlier generations on restart. |

Keep integer or decimal transport values finite. Bound selection length and command rate. The native host binds each order to the local command source. Recheck authority and target liveness at execution. Use native recording for replay. Presentation samples may be cached for seeking only after replay verification. A failed simulation or replay check is visible to the player.
