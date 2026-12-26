# T06 construction choices, unit creation and resource use

Each starting commander accepted **nine** target IDs. All four commanders together reached 425 distinct output IDs through successive `CanBuild` queries. Separate construction trials completed 16 orders, four per faction. The larger count describes possible choices under the test conditions. It does not establish that players can produce every output in an ordinary match.

The tests used the native engine with the retained FAF 3840 rules, the [reference mounts](dependencies.md) and no user mods. A fresh map script called public simulation functions. The server logged the positive choices and sampled status. Two independent replay processes repeated the observations. Only replay provided the file accesses and selector calls.

## Initial construction graph

[Commander choices](fixtures/T06/commanders.tsv) lists the positive answers at tick zero, in test order. Each commander received all 675 unit keys in [registry order](fixtures/T02/registry.tsv). The first four rows cover separate one-seat games. The last four cover one shared game. In both cases each commander accepted its faction building prefix followed by `0101`, `0102`, `0103`, `1101`, `1103`, `2101`, `2104`, `2109` or `5101`.

| Test | Commander | Prefix | Units including commander | Units with choices | Positive pairs at tick 5 | Positive pairs at tick 9 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `final1` | `uel0001` | `ueb` | 109 | 39 | 720 | 723 |
| `final2` | `ual0001` | `uab` | 107 | 37 | 690 | 693 |
| `final3` | `url0001` | `urb` | 118 | 42 | 744 | 747 |
| `final4` | `xsl0001` | `xsb` | 95 | 34 | 607 | 610 |

A [positive pair](fixtures/T06/edges.tsv) means a particular unit instance returned true for the output key at one or both samples. `1` means true and `0` means false. A pair absent from the table was negative for every sampled instance of that creator in the test. A missing instance supplies no answers. Count the 675 attempted keys once for each available instance at each tick.

The engine tests the army filter, the builder's category mask and its current restriction set. It checks no build site, budget or progress in this call. See `src/moho/unit/core/UnitBuildQueries.inl` under `Unit::CanBuild` and `src/moho/unit/core/UnitLuaGetters.cpp` under `cfunc_UnitCanBuildL`.

Of the 2,938 [category candidates](fixtures/T05/category-candidates.tsv), 2,761 passed on the first sample. Twelve additional pairs passed on the second. For example, `ueb0101` gained `zeb9501`. All twelve changes pair a `0101`, `0102` or `0103` factory with the corresponding `9501`, `9502` or `9503` target in the same faction. The test created higher-tier factories before the second sample. It did not isolate the cause of the change. The remaining 165 pairs all have commanders as creators. No test here installs commander upgrades.

### How the tests reached each unit

The [unit table](fixtures/T06/actors.tsv) records the creation sequence. Read each test independently. `seq` starts at zero for the commander. `predecessor` identifies the first sampled creator that accepted the new unit. `depth` counts those steps back to the commander.

At tick 5 the scenario queried the commander, then processed a first-in, first-out queue. It added each accepted output to the queue once, in registry order, within the T05 candidate list. The map created that output as an already complete unit with `CreateUnitHPR` and queried it immediately. No accepted key fell outside the list. The first sample therefore spans a growing army within one tick. Later units can see the earlier ones. At tick 9 the scenario queried the surviving instances again in the same order. This method establishes creation and initialization under the specified conditions. It spends no resources on the queued units and tests no construction animation for those creations.

* `x` and `z` are synthetic placement inputs. The script used the surface height and zero angles. They are not measured positions of model parts.
* `layer`, `hp`, `rate` and `choices` are the current layer, health, build rate and positive count at the indicated tick. Every recorded unit reported a complete fraction of one and health equal to its current maximum. Keep the small positive rates as reported. A nonzero rate alone says nothing about allowed targets.
* `xrb2308` returned a water layer, 9,000 health and zero choices. Its handle reported `BeenDestroyed()` by tick 9. The observer also saw `xrb2309` use the same model. The observations do not establish how those events relate.
* `ual0301_engineer`, `url0301_engineer`, `xsl0301_engineer` and `xsl0301_missile` changed build rate from 56 to 98. `url0301_cloak` changed maximum health from 19,000 to 34,000. An immediate creation sample can miss later behavior.

### Placement and movement

[Structure checks](fixtures/T06/sites.tsv) cover 217 targets whose third ID character is `b`. This grouping belongs to the test. For every target, the army's `CanBuildStructureAt` queried both recorded points. The dry site alone passed for 144 targets and the wet site alone for 37. Both passed for 20, in which case the script chose dry land. The remaining 16 used separate deposit sites. Coordinates and nearby units varied across queries. Read each row as a site-specific observation. Other IDs received scripted starting sites without a structure check.

[Deposit checks](fixtures/T06/deposits.tsv) isolate when the starting markers affect placement. In `resource1` the centers have z = 132.5 and x = 16.5, 48.5, 80.5, 112.5 or 144.5. In order these are a mass marker, a hydrocarbon marker, a direct mass deposit, a direct hydrocarbon deposit and an empty control. The script adds the same `offset` to x and z. It calls `CreateResourceDeposit` only for the two direct sites, at tick zero.

At tick zero, the two marker sites gave the same results as the empty site. By tick 5 they matched the corresponding direct deposits at all five offsets. At the mass site, `ueb1103` passed at offsets −0.5, 0 and 0.5. At the hydrocarbon site, `ueb1102` passed only at zero. The ordinary `ueb1101` passed at every empty site and failed at every direct deposit. No test sampled the exact tick when a marker took effect.

During the second unit pass the test offered a six-unit move along positive x to each unit with `TestCommandCaps("RULEUCC_Move")`. `order_9` reports whether `IssueMove` returned a command. It returned one for 208 units and nil for 65. A dash means no attempt. All 208 had moved more than 0.5 horizontal units by tick 53. `displaced_53` records that threshold only. It cannot distinguish motion caused by the order from takeoff, collision or AI activity. The test made no arrival or pathfinding assertion.

## Orders and economy

The [order table](fixtures/T06/orders.tsv) compares four active games with four controls. Each game has one seat per faction. All creators passed `CanBuild` at tick 5. The structure sites passed the army placement check. The script does not submit orders in the control games. The AI remains active on both sides of every comparison.

| Active test | Control | Setup and submitted action | First full fraction, by seat |
| --- | --- | --- | --- |
| `scout` | `scoutctrl` | Place each `0101` land factory, then request one `l0101` unit | 37, 37, 36, 52 |
| `factory1` | `factoryctrl` | Place each `0101` land factory, then request one `l0105` unit | 137, 137, 137, 137 |
| `wall` | `wallctrl` | Order each starting commander to build its `5101` structure | 24, 27, 24, 28 |
| `mobile1` | `mobilectrl` | Order each starting commander to build its `1101` structure | 134, 137, 134, 138 |

The [3,912 live samples](fixtures/T06/flow.tsv) start at tick 5. Each row counts matching targets and other units in one army, excluding the commander and the scripted factory from the other count. Health and fraction require exactly one match. In `factory1` a second matching target appeared at tick 162. The table suppresses the ambiguous values. `first_seen`, `first_progress` and `first_full` denote the first sample with a match, positive fraction and fraction of one respectively. `first_other` denotes the first other unit. A dash means no qualifying sample. These are simulation ticks, not durations or factory exit times.

`mass_usage` and `energy_usage` come from `GetEconomyUsage`, which reads the army's last actual usage. For active games without another observed unit through `first_full`, the order table sums the readings from tick 5 through that tick inclusive. It counts nonzero samples in `usage_ticks` and rounds sums to four decimal places. These figures describe the sampled army interval. They can differ from a nominal price. For example, `wall` seat 1 showed usage on ticks 9 through 24 and a positive fraction only from tick 10. `factory1` overlaps other spending before completion. Its sums stay blank. The AI in `factoryctrl` started the same target by tick 42. Subtracting control spending would mix different orders.

The active `wall` and `mobile1` runs each logged one fault involving a missing `AddUnitCallback`. Both reached full construction. The corresponding controls lacked this warning. Its cause and downstream effects remain open. See `src/moho/sim/CCommandLuaFunctionRegistrations.cpp` for order submission and `src/moho/ai/CAiBrainLuaGetters.cpp` for unit enumeration, placement and usage.

## Models and animation files

[Creation and deposit paths](fixtures/T06/access.tsv) cover `final1` through `final4`, `resource1` and `start1`. [Action paths](fixtures/T06/actions-access.tsv) cover the eight order and control games. The tables include archive paths reported for the reference SCD providers and only model and animation paths for retained NX2 providers. They omit loose map inputs and directory listings. Each `operations` field is a union. `seen_on` lists runs with at least one operation and `data_on` lists runs with `map`, `open` or `read`. A star means all runs in that table and a dash means none. A metadata check alone does not establish a load. A data operation alone does not prove use by a specific unit.

Across both tables 309 distinct SCM paths and 86 SCA paths had data operations from SCD providers. NX2 providers supplied 118 SCM paths and 26 SCA paths with data operations. The engine also accessed a wreckage definition. Unit and file counts need not coincide. Units can share a model and can create additional objects. The traces cover replay through shutdown. They do not time individual loads, establish playback of an animation or assign an animation to a unit by filename.

[Selector results](fixtures/T06/model-queries.tsv) cover 11,807 of 12,184 replay observations. The observer reported no model name for the other 377. The 3,623 groups cover 400 distinct model paths. The observer resolved each basename against a unique SCM data path in that replay. The [selector rules](model-queries.md) apply. `tests` is the union of runs contributing to the group. Numeric ranges also form a union. A single run need not cover every number in a grouped range. A miss is an observed failed test. Carrier callback rows identify the arguments the engine passed.

The unit table marks 420 associations as `query`. A replay observation paired the unit ID and model basename in that test. For example, `xrl0403` used `xrl0404_lod0.scm`. Nine `basename` rows have only the matching `<id>_lod0.scm` data access and no such selector evidence. Treat those links as candidates. No row specifies model geometry, motion curves, bounds, rendering, combat performance or transform values.

## Repeat the tests

1. From the reference directory, run `node fixtures/T06/build-inputs.mjs <new-directory>`. The [input builder](fixtures/T06/build-inputs.mjs) uses [T01 settings](fixtures/T01/settings.json), the T02 registry and the T05 candidate file. It writes fourteen private cases and launches nothing. Keep each case separate because they share the virtual name `/maps/creationlab`.
2. Prepend that case's physical `map` directory at `/maps/creationlab` to the reduced mounts. Only `start1` needs the separately provided `/maps/SCMP_012/SCMP_012.scmap`. All other cases use a new headless format 60 map with 256 cells per side, no props, type byte 1, ground at 16 before vertex row 144 and 4 thereafter, and water at 12. Its 247,432 bytes have SHA-256 `c24808dd66bcfa4acd2e995470c341a4b8bb09722afc1bd3c97f2d40f2be2441`.
3. Use the [offline server and replay commands](experiments.md#common-setup) with the case's `match.lua`, seed 9821, speed 10, the [listed stop beat](fixtures/T06/runs.tsv) and replay focus −1. The single-seat cases use `sandbox`. Four-seat games use the default victory option. All AI keys are `easy`. Keep the default `CheatsEnabled` string `false`. Use separate output directories, no listener and unused preferences.
4. Read the scenario's `LAB|` records in order. Use reported ticks. Wait durations inside nested threads can resume at different tick offsets. The order script can report beyond the server's last live beat during shutdown. Exclude those readings from the flow table.
5. Compare [all live samples](fixtures/T06/samples.tsv) through each stop beat. The replay hash identifies the first recording. Compare new recordings by beat and observation, since replay container bytes can differ. Inspect additional playback packets separately. For selector observations use the [private C++ observer](model-queries.md#reproducing-the-measurements) in another replay process with `SCFA_QUERY_TSV` set to a fresh absolute output path. The ordinary player supplies the disk trace and state comparisons only.

The builder reproduced all 69 synthetic input files byte for byte. A second live run of each case matched the first run's 1,284 state samples, 34 scheduled checks and scenario records. Both readers matched the same live prefixes and scenario records. They also agreed with each other on the playback tails and on the retained file operations per path. The [run table](fixtures/T06/runs.tsv) lists total playback packets and checks per reader, warning counts per process and raw selector counts. Common warnings included missing preferences and absent AI expansion markers. These forced stops establish no natural match result.
