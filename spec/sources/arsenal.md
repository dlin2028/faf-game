# High Plain combat

I wrote `warfare/mission/highplain_combat.lua` and `tests/test_highplain_combat.lua`. The module has no dependency on an asset catalog, profile capture, installed game file or external Lua package.

## Interface sources

- `faf-game/spec/highplain.md` describes the shared mission and the command-unit victory condition.
- `faf-game/spec/field.md` defines the 16 roles, combat rules, clock and order semantics.
- `faf-game/spec/field-feed.md` defines the 11 integers in shot and impact records.
- `.audit/interop/battle/warfare/mission/highplain_script.lua` defines the shared world, spatial queries, refresh order, native unit access, death handling and five-tick updates.
- `.audit/interop/field/warfare/lua/sim/unit.lua` and `faf-game/maps/switchyard/switchyard_script.lua` confirm the interfaces for health and destruction checks.
- `scfa-re/src/moho/entity/EntityLuaFunctions.cpp` defines the native `AdjustHealth` call and allows a nil instigator.
- `scfa-re/src/moho/entity/Entity.cpp` defines native health clamping. The module reads the resulting health before reporting a kill.

## Behavior

The scenario schedules projectiles in simulation ticks. It applies damage to native health at impact. The events describe those flights for the client. The module does not create engine projectile entities. A shot records expected direct damage. An impact records total health lost, including splash or a zero for a miss. Fire persists after a shooter falls. A destroyed shooter retains credit through the mission record and supplies no native instigator.

Team sight controls target acquisition. Generators and air defenses extend detection against aircraft. Artillery, bombers and batteries commit to an estimated ground position. The estimate uses two successive sightings. Direct fire and anti-air rounds follow their targets. Friendly units take no splash damage.

I chose the ranges and weapon statistics for this mission. The commander multiplier scales damage with maximum health to keep a concentrated eight-tank assault near ten seconds with return fire. The mission resolves victory separately.

## Tests

Run `lua5.1 tests/test_highplain_combat.lua` at the project root. I used the local test-only Lua 5.1 runtime via Python Lupa. Synthetic units test travel time, visibility, radar, splash, simultaneous kills, cooldowns, ID zero, target selection, telemetry, terminal state and an eight-tank assault. These tests do not establish in-engine match or replay equivalence.
