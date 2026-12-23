# High Plain telemetry

I wrote `warfare/mission/highplain_report.lua` and
`tests/test_highplain_report.py`. The mission needs only the engine's Lua
runtime. The synthetic test uses Python 3.9 and the test-only
`lupa.lua51.LuaRuntime` binding.

| Reference | Interface |
| --- | --- |
| `faf-game/spec/highplain.md`, `faf-game/spec/field.md`, `faf-game/spec/field-feed.md` | Army and role numbering, frame order, units, rounding, batch limits, and record fields |
| `.audit/interop/battle/warfare/mission/highplain_script.lua` | Frame call and unit, army, and world tables |
| `.audit/interop/battle/warfare/mission/highplain_industry.lua` | Catalogue fields and income units |
| `.audit/interop/arsenal/warfare/mission/highplain_combat.lua` | Shot and impact rows |
| `.audit/interop/field/warfare/lua/simInit.lua` | Module import |
| `faf-game/maps/switchyard/switchyard_script.lua` | Native LOG entry point |

I also ran the synthetic fixture on two standalone scfa-re processes.
The local probe used `scfa-re/build/local-live/headless`,
`faf-game/spec/launch.lua`, `faf-game/bin/SupComDataPath.lua`,
`faf-game/lua/` and a temporary copy of the original Switchyard scenario,
save and terrain in `faf-game/maps/switchyard/`. Each process printed all
60 expected lines. The probe ended at a deliberate stop after beat four.
It tests formatting in native Lua only. It does not demonstrate a battle.
