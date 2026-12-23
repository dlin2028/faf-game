# High Plain registration compiler

The profile worker wrote `tools/rules.py`, `tests/registration_fixture.py`, `tests/test_rules.py`, and a private `native_probe.py`.
The compiler takes a reviewed local version 1 JSON profile. It emits ordinary Lua registration calls.
It uses only the Python standard library. It does not read any installation or contact another process.

## Interfaces

* `faf-game/spec/highplain.md` sets the standalone requirement. The coordinator supplied the profile format and the reflection names and field types in `.audit/interop/interface.json`.
* `scfa-re/src/moho/sim/SimLuaFunctions.cpp` defines the registration globals and named footprint fields. `scfa-re/src/moho/sim/RRuleGameRules.cpp` describes footprint matching by occupancy and size. The engine selects the first equally close shape.
* `scfa-re/src/moho/sim/SFootprint.h`, `SFootprintTypeInfo.cpp`, and `SRuleFootprintsBlueprint.h` describe footprint masks, byte fields, and order. `scfa-re/src/moho/path/SNamedFootprint.h` and `SNamedFootprintTypeInfo.cpp` describe automatic indexing.
* `scfa-re/src/moho/lua/CScrLuaObjectFactory.cpp` and `scfa-re/src/scfa/core/reflection/ReflectionTypes.cpp` define table, array, and lexical field conversion. Named and decimal enum masks are valid registration arguments.
* Under `scfa-re/src/moho/entity/`, `EntityAttributes.h`, `ELayerTypeInfo.cpp`, `REntityBlueprint.cpp`, and `REntityBlueprintTypeInfo.cpp` describe layers, entity fields, and automatic sizes.
* Under `scfa-re/src/moho/resource/blueprints/`, `RBlueprint.cpp`, `RMeshBlueprint.cpp`, `RPropBlueprint.cpp`, `RProjectileBlueprint.cpp`, `RUnitBlueprint.cpp`, `RUnitBlueprint.h`, `RUnitBlueprintCapabilityEnums.h`, `RUnitBlueprintEnumTypeInfo.cpp`, and `RUnitBlueprintNestedTypeInfo.cpp` describe generated identities, resource paths, capabilities, and defaults. Omission keeps the native infinite weapon height limit.
* The standalone probe used `faf-game/spec/launch.lua`, `faf-game/bin/SupComDataPath.lua`, and the original Switchyard `faf-game/lua/` and `faf-game/maps/` resources. The synthetic fixture targets the runner interface from `faf-game/lua/RuleInit.lua` and `faf-game/lua/runner.lua`.

## Verification

Three Python tests check order, defaults, deletion, escaping, masks, and invalid fields.
An independent synthetic fixture exercised every supplied field type with 3,778 registrations.
Both standalone headless processes reported the specified order and displayed two native orders each.
The deliberate early stop limits this result to startup. It establishes no installed compatibility or match outcome.
