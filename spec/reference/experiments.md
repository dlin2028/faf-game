# Native reference experiments

These measurements describe behavior with the reference installation available to an isolated assessor. An implementer can read the tables here without access to that installation. The tables provide test inputs, identifiers and expected results. None supplies the unrecorded terrain or unit transforms that would produce those results.

## Common setup

Use the [T01 reduced mounts](dependencies.md), the native `server_x64.exe` for a private no-listener match and `headless_x64.exe` in a fresh process for replay. Both are builds of the pinned engine with server support enabled. The [binary pins](fixtures/T03/pins.tsv) identify the two builds used. Local builds used the available Windows 10.0.26100.0 UCRT. Upstream reports its parity baseline with SDK 10.0.22000.0. Keep the math runtime in every comparison record.

Use all [default keys and typed values](settings.md), plus the scenario file and per-experiment changes. The two empty tables `GameMods` and `Observers` are present. Set each occupied seat as in [the slot contract](settings.md). Use no user mods. An assessor command file assigns a numeric `MatchSeed` and a `MatchConfig` table containing those four fields. It must be created locally from allowlisted values. A remote match description cannot provide executable Lua.

```text
server_x64.exe --match <file> --out <out> /init <trial-init>
  --speed 10 --stop-beat <limit> --digests <checksums>
  --state-digests <states> /prefs <unused> /nosound /notelemetry /nobugreport /nosteam

headless_x64.exe --replay <out>/game.scfareplay /init <trial-init>
  --focus -1 --digests <checksums> --state-digests <states>
  --blueprint-order <ordinals> --disk-trace <access>
  /prefs <unused> /nosound /notelemetry /nobugreport /nosteam
```

Each output goes to a new location. The speed argument is the runner's pacing request. Preserve the in-game `GameSpeed` option from the launch. Both inputs must be recorded. Keep the independent checksum file for every recording. Observed T03 and T04 baseline recordings selected source 0. Source 255 denotes no authority. A zero mismatch count from the runner alone is insufficient. Preserve all differences, even between two runs using the same engine. See `src/headless/ReplayRunner.cpp`, `src/headless/HeadlessMain.cpp`, `src/server/ServerMain.cpp`, and [replay closure](replay.md).

Compare the native check at beat 0 and then each scheduled multiple of 50 through the live end. Compare published states by beat with the same focus, stream and build options. Require strictly consecutive state offsets beginning at zero. Never truncate the live reference to the shorter recording. Record extra playback packets separately. Once a completed game's first game-ended event is identified, compare that event and the final result before classifying later output as shutdown. For forced stops, no amount of matching tail data proves a natural result.

## T02 · Map starts

The 54 inputs use the exact `scenario_file` strings in [maps.json](maps.json), seed 9821, slots 1 and 2, factions 1 and 2, teams 2 and 3, and personalities `easy` and `adaptive`. Stop at beat 75. Expect 76 live packets with no winner and reason `--stop-beat`. No player sent a human order. The server reported no failed starts. The replay processes yielded 79 through 92 packets, including shutdown. All 108 scheduled checks and 4,104 live state samples agreed when compared at the same beat. The experiment used one two-AI case per map. More players, a different start, an option change or an interactive lobby are distinct cases.

| Artifact | Use |
| --- | --- |
| [Starts](fixtures/T02/starts.tsv) | Identify recording, both expected checksums, packet counts, warnings and file counts for each scenario. `notices` counts log lines prefixed with warning or error. |
| [State samples](fixtures/T02/states.tsv) | Compare 76 records per scenario by beat. No trajectory or scripted action is inferred from a digest. |
| [Registry](fixtures/T02/registry.tsv) | Match all 5,334 zero-based positions. The first tab separates the ordinal and the second the inferred object class. Retain the entire remaining field including spaces, signs and decimal points. |
| [Path table](fixtures/T02/access.tsv) | Resolve every observed path to the correct provider. Each path has the union of operation names, the scenarios on which it was seen and those with a data operation. A star denotes all 54 and a dash denotes none. |
| [File classes](fixtures/T02/classes.tsv) | Account for 3,443 distinct paths. Of 469 with a data operation, 162 are map files, 285 models, 21 animation files and one a prop definition. The separate scenario definitions were consumed at launch. |
| [Model queries](fixtures/T02/model-queries.tsv) | Check the measured call contracts using the [query rules](model-queries.md). The table has 905 grouped rows for 193 unambiguous paths. |

All 54 inputs produced the same sequence of identifiers. The engine reported 3,701 meshes. The subsequent identifiers comprise 675 unit-style keys, 565 prop paths and 393 projectile paths. The latter 393 include 92 under `/effects/`. The class labels in the table follow the observed registration ranges, path suffixes and native content-table counts. They are distinct from buildable units and player choices. An example of a legal machine key is `spawn_dummy_1010_-4.5-4.5_11`. Parsing by a fixed length or one alphanumeric run loses identifiers.

The startup checksum had **five distinct values**. The most frequent one occurred on 48 maps. The other six cases were `SCMP_006`, `SCMP_010`, `SCMP_011`, `SCMP_017`, `SCMP_030` and `SCMP_033`. Registry equality cannot predict a single global startup checksum. The observations do not establish which map or setup property caused each difference. Select the expected sample from the full launch tuple.

## T03 · Natural finish

Use `/maps/scmp_012/scmp_012_scenario.lua`, seed 4165, two seats and the same default options. Slot 1 is faction 1, team 2, personality `rushcheat`. Slot 2 is faction 3, team 3, personality `easy`. Use a safety stop at beat 28,000. It was never reached. The native server reported a natural game end, with no stop reason or error. The first player received `victory 10` and the second `defeat -10`. Match the tokens and the army assignment.

* The server reported 10,816 packets from beat 0 through 10,815. The first and final beat in this interval are inclusive. The fresh replay reported its game-ended event at 10,815, followed by packets 10,816 and 10,817. Compare the [217 checksums and 10,816 states](fixtures/T03/samples.tsv). The two extra packets are outside this recording's live prefix.
* A separate replay using `--focus 0 --bot-obs-every 5` reported simulation tick 10,815 at beat 10,815. All 217 scheduled checks agreed. The different focus changed published state from the first beat. Read the [raw stream description](fixtures/T03/stream.json) and [on-disk reports](fixtures/T03/reports.tsv) with the [producer rules](replay.md#recorded-producer-profiles). The final record was Advance, even though the game ended.
* The supplied `main_x64.exe` played this same recording via `/replaykeyframes` with the originally supplied initialization. Its 10,818 published-state rows, 217 checksums, registry order and game-ended beat all matched the console reader. It did not provide an independent retail opponent or an independent implementation of the game rules. The server's result tokens were observed directly. The headless end flag alone gives no independent evidence of which player won.
* [Resolved paths](fixtures/T03/access.tsv) and the [counts](fixtures/T03/classes.tsv) cover this longer scenario. [709 grouped model observations](fixtures/T03/model-queries.tsv) resolve to 65 paths. The selector probe produced the same 217 checksums and all 10,818 playback state records as the uninstrumented reader. The `GetBestAttachPoint` result for a passenger is a gameplay input, including a missing attachment. Refer to `src/moho/ai/CAiTransportImpl.cpp` for the consumer.
* Warnings are part of the evidence. The server logged 42 warnings and no lines tagged as errors. It reported a missing preference binding during session setup and 37 discarded-object warnings during effect processing. The console player reported the same two fault categories. The supplied executable reported 39 fault lines including 37 discarded-object warnings, a localization fault and a session initialization fault. Matching checksums do not make those calls correct. Investigate regressions against the original configuration separately.

## T04 · Choice and roster coverage

The [case list](fixtures/T04/runs.tsv) contains 229 different native server starts. Their exact defaults are fixed in [settings.json](fixtures/T01/settings.json). Use the lowercase map key for both directory and file stem. Build the scenario path as `/maps/<key>/<key>_scenario.lua`. Use ordered, comma-separated vectors of factions, teams and AI keys. Seat indices start at 1. The override is either absent, denoted by a dash, or one key paired with a JSON scalar in `wire_value_json`. Parse the scalar once. `replay_sha256` identifies the raw server output. The [sample table](fixtures/T04/samples.tsv) carries the complete 18,113 live records, including all checksummed beats.

| Group | Inputs | Stop |
| --- | --- | ---: |
| Defaults | `scmp_012`, seed 9821, two AIs as in T02 | 52 |
| One changed key | One run for each of 208 nondefault choices across the 33 keys, all other choices at default | 52 |
| Personality | Each of the 12 AI keys in slot 1 against `adaptive` in slot 2. Factions rotate as recorded. | 550 |
| Player count | One through eight `medium` AIs on `scmp_001` with alternating teams and cycling factions. The one-seat control uses `sandbox`. | 52 |

All 229 reference starts reached their requested stop without a result. This exercises typed launch choices, including all 241 values when the defaults are counted. It does not imply that each choice changed a state or was available from the deployed lobby. Only the isolated changes to fog and prebuilt units changed the beat 50 checksum in the single-key cases. The checks cannot establish later effects of the other options or arbitrary combinations.

The first replay pass focused on army 0 for the 21 default, personality and seat-count cases. All scheduled checks agreed. All 21 differed from the unfocused server's published state. This is a required comparison control. The `focused_checks_equal` column records only the equality of those checksums. The separate `playback_checks` and `state_prefix` columns compare a fresh replay at focus −1, including all emitted states through the server stop. All 229 replays matched all scheduled checks and all 18,113 live states in this comparison. A dash means no observation. It never means success.

A third playback pass used the [selector observer](model-queries.md) at focus −1 on all 229 files. All check and state prefixes still agreed with the live data. The [3,288-path access table](fixtures/T04/access.tsv) uses T02's column rules, with test IDs in place of scenario IDs. It includes 65 model and 10 animation reads. The [286 grouped observations](fixtures/T04/model-queries.tsv) cover 35 unambiguously resolved models. The observer omitted unidentified inputs and six basenames with no unique matching installation path. For example, `/units/xsl0001/xsl0001_lod0.scm` resolves to `units.scd` with data reads in six opponent cases and each roster of size four through eight. The [creation trials](construction.md) independently observed its aim, builder and foot selectors.

The [economy samples](fixtures/T04/economy.tsv) and [unit samples](fixtures/T04/units.tsv) are from the focused AI cases. Use the single observer's `--bot-obs` with `--focus 0 --bot-obs-every 50`. They cover beats 0, 50, …, 550. Preserve the order of rows within a sample. In the unit table the entity identifier is a native number, the blueprint is the machine key, the health and maximum are world quantities, `fraction` describes construction, `busy` is the observed status, and `work` describes progress. Reconstruction of an unobserved command or hidden AI state from a snapshot is invalid. The economy columns carry the two resources separately, in observer units. Income and spend are per simulation interval. Compare the precision actually reported. See `src/headless/BotObservation.h` and `tools/neural-bot/obs.py`.

| Faction slot | Initial unit | Health at beat 0 | Maximum at beat 0 |
| ---: | --- | ---: | ---: |
| 1 | `uel0001` | 12,000 | 12,000 |
| 2 | `ual0001` | 11,000 | 11,000 |
| 3 | `url0001` | 10,000 | 10,000 |
| 4 | `xsl0001` | 11,500 | 11,500 |

These rows are observed first-commander behavior for the stated matches. They do not imply the same physical geometry, starting resources, player order or random-selection rules on other versions. Keep the AI and its equilibrium behavior in the pinned external FAF dependency.
