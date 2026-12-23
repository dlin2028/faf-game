# Switchyard 1

Switchyard is an original two-player control game for the scfa-re headless simulation.
The pilots contest three substations with squads of ground vehicles.
Play takes place in a 128 by 128 yard. North is decreasing Z.
There is no requirement to match the appearance, names, maps, music or story of another game.

## Rules

1. Give each player three runners. West starts at X 18, east at X 110. Use Z 32, 64, 96 in that order on both sides.
2. Place a substation at X 64 in each lane, at the same Z values as the runners. All runners can see the entire field. A player can move any of their runners to any point on the field. Only the owner can give orders.
3. Every ten simulation ticks, count living runners within a closed circle of radius 10 around each station. The side with more runners there earns one charge. A tie earns neither side a charge. Runners can move between lanes at any time.
4. Resolve all three stations before testing the score. End when either side reaches 60 charges or tick 1500 arrives. The higher total wins. Equal totals mean a draw. Report both totals, the tick and the winner. West is player 1, east is player 2, and 0 is a draw.
5. An automated player sees only the same positions and public score as the human. It issues normal move orders through its own command source. It cannot change the simulation. Bot duels, one human against a bot and two humans use identical scoring and networking.

## Engine interface

The map lives at `/maps/switchyard/switchyard_scenario.lua`. The data root has `bin/SupComDataPath.lua`, `lua` and `maps`. Launch the match with two human command sources in fixed slots, different teams, UIDs 101 and 102, factions 1 and 2, seed 436. Any CPU pilot controls a human command source externally. Use one independent mobile blueprint, `sy_runner`, and original geometry. Use a smooth, passable field with no props, water or resources. Preferred top speed is 7 units per second.

The simulation logs `YARD score T W E` each scoring tick, then `YARD end T W E V` exactly once on completion. T is the tick, W and E are totals and V is the winner. It calls the engine end-of-game API. Do not synthesize an end in the launcher.

The local controller receives one JSON object per observation via the engine's bot observation stream. Army indexes are zero based. Each own-unit row begins with id, blueprint, x, y, z, health. Preserve native unit IDs. The client state at `GET /state` on a private seat URL is JSON with keys `seat` (0 or 1), `tick`, `score` ([west,east]), `units` (array of objects with numeric id, side, x, z), `winner` (null until verified, then 0, 1 or 2), `error` (null or a string). To order one runner, POST JSON with keys `id`, `x`, `z` to relative URL `move`. Coordinates range from 1 to 127 inclusive. A new move replaces the last move.

## When a match counts

Run two scfa-re processes over the native link. Keep the engine's catalog, checksums and mismatch reporting intact. Capture both sides and require equal tick numbers and digests including tick zero. Require a two-way link, activity on both command sources for automated tests, equal scores, a natural game end and zero native desyncs. Replay both recordings and compare gameplay against the live logs. Change an input on one side and show that the comparison fails. A timed stop, replay alone or missing proof is insufficient.

Report the boot profile and actual dependencies separately for each peer. An original shared ruleset is a custom game. A claim of compatibility with the unmodified installed game requires passing the same checks against its own catalog, scripts and AI. Track that result separately.
