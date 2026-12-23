# High Plain independent boot

I authored `warfare/bin/start.lua` and the Lua files below under `warfare/lua/`. I used the launch and isolation requirements from `faf-game/spec/highplain.md`, SHA-256 `252aeea669be24d0f1871f653fe1338397dd9acd25be7578f0357dedb0457ea9`, and `faf-game/spec/independence.md`. I wrote the runtime for two human command sources and 14 scenario-controlled armies. The map assigns alliances, starts and units. The boot adds mass and hydrocarbon deposits, with sizes 1 and 3 as specified by `.audit/interop/battlemap/tools/highplain.py`. The caller mounts the map separately. The startup script mounts only the independent Lua, unit and environment folders.

I used the following engine interfaces, relative to `scfa-re/src/moho/`. The unit and script classes use native methods. I did not use an installed game, engine code in the Lua, historical materials or online examples.

- `misc/StartupHelpers.cpp` supplies `InitFileDir` and the virtual mount fields for `bin/start.lua`.
- `sim/WldScenarioInfo.cpp`, `sim/CWldSessionLoaderImpl.cpp`, `sim/SimSyncData.inl`, `sim/STIMap.cpp` and `sim/CArmyLuaFunctionRegistrations.cpp` define engine loads for `dataInit.lua`, `SessionInit.lua`, `system/saveload.lua`, `TerrainTypes.lua` and `gameColors.lua`.
- `lua/CScrLuaObjectFactory.cpp`, `script/CScriptObject.cpp`, `sim/SimSetup.inl`, `sim/SimTick.cpp`, `sim/CArmyImpl.cpp`, `sim/SimLuaFunctions.cpp` and `sim/SimLuaSetters.cpp` define imports, startup, sync, command-source numbering and deposits for `simInit.lua`.
- `sim/SimStartupRegistrations.cpp`, `ai/CAiBrain.cpp`, `ai/CAiBrainLuaFunctionThunks.cpp`, `sim/CPlatoon.cpp`, `sim/CPlatoonLuaFunctions.cpp`, `unit/core/Unit.cpp`, `ai/CAiNavigatorImpl.cpp`, `sim/ReconBlip.cpp` and `unit/core/UnitWeapon.cpp` specify the method tables and class names for `aibrain.lua`, `platoon.lua`, `armordefinition.lua`, `sim/Navigator.lua`, `sim/Blip.lua` and `sim/Weapon.lua`.
- `entity/Entity.cpp`, `entity/EntityLuaFunctions.cpp`, `unit/core/UnitGuard.inl`, `unit/core/UnitDeath.inl`, `unit/core/UnitCollision.inl`, `unit/core/UnitLuaGetters.cpp`, `sim/CDamage.cpp` and `projectile/Projectile.cpp` specify the engine's physical fallback modules, callbacks and health operations for `sim/unit.lua`, `sim/prop.lua` and `sim/projectile.lua`.

The coordinator supplied the protocol tokens `uel0001`, `ueb1101` and `ueb1103` and described their observed income, upkeep, opening grant, and marker placement. The engine defines per-second rates, the next update publishes a deposit, and resource grants limit production. I used `unit/core/UnitEconomy.inl`, `unit/core/UnitGuard.inl`, `unit/core/UnitLuaSetters.cpp`, `sim/SimLuaSetters.cpp`, `task/CLuaTask.cpp`, `unit/CUnitMotion.cpp` and `entity/EntityLuaFunctions.cpp` for those callback and timing contracts.

I wrote a separate land-weapon experiment under `optional/fire/`. The files `Weapon.lua`, `projectile.lua` and `collision.lua` use native target acquisition, launch, collision filtering and impact damage. I used `unit/core/UnitWeapon.cpp`, `entity/ELayerTypeInfo.cpp`, `projectile/Projectile.cpp`, `projectile/ProjectileStartupRegistrations.cpp`, `sim/SimLuaGetters.cpp`, `sim/CDamageLuaFunctionRegistrations.cpp` and `collision/CColPrimitiveBaseTypeInfo.cpp`. It requires the caller to choose a muzzle when a unit needs a particular bone.

## Private synthetic tests

I wrote local test fixtures and `probe.py` under `.audit/interop/field/`. The fixtures used `faf-game/spec/launch.lua`, `.audit/interop/interface.json`, the new synthetic map at `.audit/interop/battlemap/.local/maps/highplain/` and native interfaces in `scfa-re/src/headless/LiveLockstep.cpp`, `scfa-re/src/headless/HeadlessMain.cpp`, `scfa-re/src/moho/resource/blueprints/RUnitBlueprintEnumTypeInfo.cpp`, `scfa-re/src/moho/unit/core/UnitLuaFunctions.cpp`, `scfa-re/src/moho/unit/core/UnitLuaSetters.cpp` and `scfa-re/src/moho/sim/CDamageLuaFunctionRegistrations.cpp`.

Two native loopback sessions used `scfa-re/build/local-live/headless` and a private test mount for the synthetic map. I verified 16 ground units, 16 aircraft, both human command sources, scenario orders, production, damage and destruction. Both peers and both replays matched on 50 per-beat digests starting at zero. All gameplay observations matched their replays. The synthetic power and extraction test confirmed both production and consumption rates, one opening grant on tick 9 for placement on tick 4, and removal of the attached marker after the building died. A separate opt-in experiment produced three 24-point native projectile hits and all 44 digests matched across both peers and both replays. These probes use scripted test endpoints and synthetic registration tables. They do not test the private `--extra-map` flag, a full combat result or compatibility with the installed peer.

## Timing trials

The coordinator reported the motion behavior of the identifiers `uel0105`, `uea0101`, `uea0102`, `uea0103`, and `uea0203`. I used `scfa-re/src/moho/unit/CUnitMotion.cpp`, `scfa-re/src/moho/sim/SimLuaFunctions.cpp` and `scfa-re/src/moho/unit/core/UnitGuard.inl` to identify motion events, intel refresh and build completion callbacks. The main script creates production markers after vision and production initialization. I tested separate versions at `optional/ordered/lua/{simInit.lua,sim/unit.lua}` and `optional/air/lua/sim/unit.lua` with synthetic placements, motion and destruction. Moving the marker creation to the end of the build callback produced the same placement digest as creating it just after the native constructor returned. Flight vision refresh changed the first motion digest and subsequent digests with no change in the synthetic position observations. Each variant matched on both native peers and both replays.

The coordinator confirmed the order of aircraft and their attachments on takeoff and the engineer transition from Cruise to Stopping. I incorporated the flight vision refresh in `warfare/lua/sim/unit.lua`. The marker is removed at Stopping or Stopped, and is recreated when either leads to Cruise or TopSpeed.

The local test `RESTART=1 AIR=1 python3 probe.py` verified marker removal at tick 18 and replacement at tick 19 for a ground unit that resumed during braking. Another resumed from a full stop at tick 27. The synthetic engineer variant `RESTART=1 AIR=1 AMPHIBIOUS=1 python3 probe.py` verified immediate removal on Cruise to Stopping at tick 4. I corrected the synthetic footprint from land-only to the amphibious occupancy mask 9 specified in `scfa-re/src/moho/resource/blueprints/RUnitBlueprint.cpp` after the engine rejected its missing path table. Each corrected run matched all 50 digests across both peers and both replays, with no gameplay observation differences on replay.

## Flight and sensors

The coordinator reported that a horizontal start while already airborne does not refresh vision. I changed the aircraft vision update to the vertical events for aborted descent (Down to Top), completed landing (Down to Bottom), and takeoff (Bottom to Up). I used the reported sensor profiles for radar on `uel0101`, radar at radius 65 on `uea0103`, and Omni on `uel0001`. I checked sensor access and blueprint fields in `scfa-re/src/moho/entity/intel/CIntel.cpp`, `scfa-re/src/moho/resource/blueprints/RUnitBlueprintNestedTypeInfo.cpp` and `scfa-re/src/moho/sim/SimLuaFunctions.cpp`.

The synthetic command `INTEL=1 DESCENT=1 AIR=1 RESTART=1 python3 probe.py` covered all three vertical transitions at ticks 10, 37 and 45 using fabricated aircraft with automatic landing. The plane ordered forward at altitude on tick 2 entered Cruise on tick 3 with no extra vision update. A separate set of sensor assertions checked the presence and absence of the intended channels on 16 pairs of units. The synthetic ground sensor radii were chosen for the test only. Both live peers and their replays matched on all 50 digests.

## Direct braking from rest

The coordinator observed a neutral marker created and destroyed during a single aircraft transition from Stopped to Stopping. I separated marker creation on departure from marker cleanup during braking. The native event names and aircraft motion fields come from `scfa-re/src/moho/unit/CUnitMotion.cpp` and `scfa-re/src/moho/resource/blueprints/RUnitBlueprintNestedTypeInfo.cpp`.

I exercised this case with a synthetic nearby waypoint in `NEAR=1 AIR=1 DESCENT=1 INTEL=1 RESTART=1 python3 probe.py`. The engine produced Stopped to Stopping at ticks 8 and 30. At both ticks the test verified that the new entity had been destroyed and the unit held no marker when the callback returned. The normal ground and amphibious restart variants also passed. Each run matched all 50 digests on both peers and both replays.

## Resource orientation

The coordinator observed one simulation `Random(0, 360)` per resource during startup. I used the zero-based marker names, orientation arrays and deposit ordering defined in `.audit/interop/battlemap/tools/highplain.py` and the generated High Plain map, plus the simulation `Random` and `CreateResourceDeposit` interfaces in `scfa-re/src/moho/sim/SimLuaFunctions.cpp`. In `warfare/lua/simInit.lua`, I assigned the sampled heading in radians to the resource marker's vertical orientation axis. The same scenario marker provides the position, type and size for deposit creation.

With `RESOURCES=1`, the local test checks 408 deposit markers during scenario population. It compares their positions and sizes to the generated map and the full ordered list of headings across both live peers and both replays. The combined aircraft and ground test, amphibious restart test, economy test, and optional projectile test passed with 50, 50, 38 and 44 matched digests respectively.

## Damage sites

The coordinator supplied numerical observations for 16 unit types. They specified how many sites to create per group, how many attachment slots each type has and the number of commander zones for each style and band. I used the callback signature and quantized health contract in `scfa-re/src/moho/entity/Entity.cpp` and the native `Random` API in `scfa-re/src/moho/sim/SimLuaFunctions.cpp`.

The unit retains each group in `DamageSites`, indexed by the health band just left. Each site has a style and slot. Commander sites retain the ordered list of affected zones, including repeated choices. The simulation stores these attributes for rendering. It does not render the effects. A hit that skips bands creates one group, and a new hit after repair replaces that band's earlier group.

The synthetic `DAMAGE=1 RESOURCES=1 python3 probe.py` uses native health changes on all 16 roles. I checked the exact order and arguments of random draws against the recorded sites, including both commander styles on all three bands. The test covered same-band changes, full health, multi-band damage, repairs, zero-bucket and negative health, and the resource headings. Both live peers and both replays matched on 50 digests.

## Integration evidence

The registration profile and raw traces stayed outside the implementation workspace. The coordinator used test scenarios with position, health and movement observations and a local engine build that reported numerical requests to the public simulation Random API. A 7 by 7 health transition sweep distinguished damage markings from ordinary health changes. The scenario and the reference data directory were separate. The observer is absent from the shipping driver. With the new callbacks, a mixed 16-army launch reported its outcome on tick 5865 with equal native checks on all 5867 beats. That experiment used a preliminary version of the scenario. The package tests cover the integrated version separately.
