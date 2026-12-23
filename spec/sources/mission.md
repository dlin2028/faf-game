# High Plain mission

I wrote four map modules under `warfare/mission`.

- `highplain_script.lua` starts the armies, maintains unit records and the spatial index, resolves commander losses, and ends the native game.
- `highplain_industry.lua` records site claims and queue state. It uses the army brain to pay for construction and research.
- `highplain_general.lua` plans expansion, recruitment and deployments for each automated army.
- `highplain_orders.lua` checks the command source and processes orders on this map.

## Inputs

The new `faf-game/spec/field.md`, `highplain.md` and `field-feed.md` specify the scenario, role IDs, command fields, timing and telemetry. The new `faf-game/maps/switchyard/switchyard_script.lua` confirmed the native start, game tick, position and end APIs.

I used these engine source paths for Lua interface facts. Paths in this list are relative to `scfa-re/src/moho`.

- `sim/SimLuaGetters.cpp`, `SimLuaSetters.cpp`, `SimLuaFunctions.cpp` and `CCommandLuaFunctionRegistrations.cpp` identify game time, one-based command sources, army access, heights, alliances, game end, and movement and guard arguments.
- `entity/EntityLuaFunctions.cpp`, `unit/core/UnitLuaFunctions.cpp`, `UnitLuaGetters.cpp`, `UnitLuaSetters.cpp` and `EFireStateTypeInfo.cpp` identify army numbers, creation, native health, production, motion and hold-fire settings.
- `ai/CAiBrainLuaGetters.cpp`, `CAiBrainLuaFunctions.cpp` and `EEconResourceTypeInfo.cpp` identify native income, stored resources and payments.

I checked these new integration inputs under `.audit/interop`.

- `battlemap/.local/maps/highplain/{highplain_scenario,highplain_script,highplain_data}.lua` defines starts, deposits and the two scenario entry points.
- `field/warfare/lua/{simInit,SessionInit,aibrain,sim/unit}.lua` defines the standalone import mechanism, native entity initialization and opening grant.
- `arsenal/warfare/mission/highplain_combat.lua` and `report/warfare/mission/highplain_report.lua` consume the shared scenario records. `force-summary.txt` supplied aggregate position and force checks.

## Tests

The local `checks.py` uses `synthetic.py`, `synthetic.lua` and the test-only Lua 5.1 interpreter to exercise orders, growth, spending, commander deaths, simultaneous losses, and final frame timing. The synthetic model uses simplified movement and invented health values. `trials.py` compares outcomes for different seeds. Native live and replay verification runs separately.

The `recommended/warfare/mission` set keeps the original entry point and economy. I revised `highplain_general.lua` to try a flanking route when the force loses an army's worth of units without spotting a distant commander. I revised `highplain_orders.lua` to apply a building order to a single selected builder and reject duplicate sites. I tested the combined set with `PYTHONPATH=../deps python3 -B checks.py -v` from the private trial directory. The six checks cover growth, command ownership, cost and timing, site capture and duplicate orders, changes of route, and commander losses. `options.py` exercises the general on multiple seeds with the same synthetic movement model.

## Portable mission tests

I adapted my synthetic trial into `tests/test_highplain_mission.py` and `tests/mission_double.lua`. The tests use the project's `tools/highplain.py` functions `layout()` and `lua()` for original starts and deposits. They load the six public `warfare/mission/highplain_*.lua` modules with optional test-only `lupa.lua51`. The engine double uses invented unit statistics, a flat field, linear travel and simplified storage. It exercises mission behavior without native game files or network access.

## Native entity IDs

The `cfunc_EntityGetEntityIdL` binding in `scfa-re/src/moho/entity/EntityLuaFunctions.cpp` returns a decimal string. I updated `highplain_script.lua` and `highplain_orders.lua` to convert those strings to numbers at unit creation and selection. This keeps the unit index, recorded target numbers and combat tie breaks consistent. The Lua test double returns strings. The new tests cover guarding ID 0, explicit focus fire on ID 15728640 despite a nearer target, and removal of a destroyed unit from the index. All ten mission tests passed with the updated modules.
