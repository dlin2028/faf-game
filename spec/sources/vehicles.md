# High Plain model generation

I wrote `tools/vehicles.py` and `tests/test_vehicles.py`. The generator builds original geometry from tapered plates. The unit identifiers select roles and the profile supplies virtual paths, dimensions and target names. I used synthetic records only. I did not inspect any installed assets, extracted registrations or earlier project files.

The specification was `faf-game/spec/highplain.md`, SHA-256 `252aeea669be24d0f1871f653fe1338397dd9acd25be7578f0357dedb0457ea9`. I followed `faf-game/spec/independence.md`. The key and type list was `.audit/interop/interface.json`, SHA-256 `15f6e53e73999cedbbaf50f4dd337a61179763bb00d41291a0e1afa74ce18092`.

## Interface sources

- `faf-game/tools/mesh.py` is my independent Switchyard generator. I checked its existing single-bone file layout.
- `scfa-re/src/moho/resource/SScmFile.h`, `scfa-re/src/moho/animation/CAniSkel.cpp` and `scfa-re/src/moho/resource/RScmResource.cpp` specify the SCM fields, skeleton records, transforms, bounds and attachment counts.
- `scfa-re/src/editor/tools/EdScm.cpp` and `scfa-re/src/editor/tools/EdScm.h` specify SCM version, section labels and alignment.
- `scfa-re/src/moho/resource/blueprints/RMeshBlueprint.cpp` specifies relative names, source prefixes and zero-based LOD fallback names.
- `scfa-re/src/moho/resource/blueprints/RUnitBlueprint.cpp` and `scfa-re/src/moho/resource/blueprints/RUnitBlueprintNestedTypeInfo.cpp` describe target bones, firing solutions and display scale.
- `scfa-re/src/moho/unit/core/UnitWeapon.cpp`, `scfa-re/src/moho/sim/ManipulatorLuaFunctionThunks.cpp` and `scfa-re/src/moho/ai/CAimManipulator.cpp` describe the Lua muzzle argument, aim controller arguments and fallback order.
- `scfa-re/src/moho/unit/core/UnitMotionTick.cpp`, `scfa-re/src/moho/unit/CUnitMotion.cpp`, `scfa-re/src/moho/unit/MotionPrepass.cpp` and `scfa-re/src/moho/unit/tasks/CUnitMoveTask.cpp` establish the bone transform lookup and motion interface.

## Bone contract

Every model has Root 0, Yaw 1, Pitch 2 and Muzzle 3. Additional `AI.TargetBones.*` names attach at the center height. These transforms describe the new models. The native motion interfaces checked do not require named wheel bones. A Lua aim controller needs matching names or numeric indices. A projectile uses the requested bone's world transform. The reflected fields alone do not determine a particular script's hardpoint names, ordered transforms or launch behavior. A script that requires different hardpoints needs a separately specified attachment contract.

## Verification

Run `python3 tests/test_vehicles.py -v` with Python 3.9 or later. The synthetic catalog tests inspect all 16 roles, section layouts, transforms, geometry, per-unit overrides, repeatability and rejected output paths. They do not establish native combat or lockstep equivalence.
