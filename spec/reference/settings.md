# FAF 3840 settings and armies

Use [settings.json](fixtures/T01/settings.json) as the wire-value catalog for the selected ruleset. It contains the 33 keys, 241 choices across them, 33 defaults and 12 AI personality identifiers returned by the engine. It omits UI labels, tips and translations. Only `AllowObservers` uses booleans. All other listed choices use case-sensitive strings. Never convert a string that looks numeric or boolean. Even the decimal spelling can matter to a peer. In particular, preserve `"1.0"`, `"false"`, `"Off"`, `"no"` and `false` as distinct values.

## Resolve the requested match

1. Select a compatible ruleset. Verify its actual provider digests against the [input table](fixtures/T01/pins.tsv). Keep package precedence fixed. Refuse an unknown version in a certified session. Report which input differs. The game engine can fall back to an older version if its version file is absent. Treat that fallback as a failed version check.
2. Build the option list in the recorded group and value order. An option's `index` is the one-based default position. Every one in this profile resolves to the `default` column. Use the literal `default` value if a future profile has a null index. A missing group, empty AI list, duplicate key, unknown choice, or a value of another type invalidates this profile.
3. At local setup, initialize the desired settings from that table. Preserve the host's actual presence or omission of fields in a received, versioned launch. A reference client's preference or a service rule may change the selected default. Read the final launch as the decisive input. Keep map selection, balance, sharing and observer permissions under the host's authority. Resolve location and faction choices before freezing an ordinary concrete launch. A local planner must not repeat a random draw already made by the host.
4. Add `ScenarioFile` as a virtual scenario pathname and insert the occupied slots, observers and allowed mods described in [the peer contract](peer.md). Put the ruleset options in `GameOptions`, independently of which panel contains them in the UI. Never insert picker labels or an option's ordinal in place of its key. Retain a fixed copy of the agreed launch. Changes go through a new agreement.
5. Invoke the pinned engine's `BuildLaunchInfo` with the agreed seed. The native engine and mounted FAF rules apply their own options, including simulation fixes. Do not reinterpret the option table as a second rules engine. In this stack `SCFA_GetGameDataVersion` looks up the mounted version module. `SCFA_BeginSession` uses a recorded version for playback when available and honors a launch's explicit simulation fixes. The standard reference trials reported version 3840 and the bit mask `0x1F`. Treat unexpected flags or an unknown fix as a distinct case. See `src/moho/sim/FafGameVersion.cpp`.
6. Validate behavior separately at the picker, launch, and simulation boundaries. A direct start with a preselected map does not exercise a random-map picker. A direct roster cannot test automatic team balancing. An isolated server cannot test a peer's acceptance of an extension. Consult [the adapter contract](adapter.md) and record any narrowing by the actual lobby.

## Defaults by group

Each bullet names an input group. The JSON table gives the complete ordered choices.

* **globalOpts** has 22 entries. Start with share until death, the same disconnect policy, exploding disconnected commanders, ranked eligibility requested, observers off, unit cap 1,000 shared with allies, explored fog, commander-based victory token `demoralization`, three timeouts, delay token `"90"`, normal speed, cheats off, enemy civilians revealed, prebuilt units off, no initial truce, map randomization off, score hidden, manual transfers allowed, replacement AI off, and instant assist off.
* **teamOptions** has five entries. Start with fixed spawn assignments, locked teams, no automatic teams, no common army, and overflow sharing enabled.
* **AIOpts** has six entries. The economy and build multipliers default to `"1.5"`. Both range from `"0.5"` to `"5.9"` in steps of 0.1. The tactical missile setting defaults to `"0"`. The land and naval limits default to `"5"` and `"4"`. The final token in each expansion limit list is `"99999"`. The omniscience option defaults to `"on"`. Do not assume every AI consumes each field.

Three one-choice keys are still meaningful launch fields. They are `DisconnectShare`, `DisconnectShareCommanders` and `AIReplacement`. Preserve them when sent. The 17 no-rush choices include the disabled token, one through five minutes, and five-minute steps through 60. `CArmyImpl.cpp` under `ResolveNoRushTicks` resolves a legal minute token to 600 simulation ticks per minute. The army applies the scenario radius, falling back to 100 where absent, and its per-army offsets. At 10 ticks per second, five minutes means 3,000 ticks. Compare boundary ticks 2,999, 3,000 and 3,001. A missing, zero or unusable cap falls back to 500 in `ResolveUnitCap`. A fresh setup sends `"1000"` instead of relying on that fallback.

## Slot fields and AI

An occupied slot is a one-based numeric key in `PlayerOptions`. Use its actual slot key to look up the corresponding scenario army. The `StartSpot` display value alone cannot remap that lookup. Preserve holes. [maps.json](maps.json) gives the observed ordering and count for every installed scenario. A team value of 1 has free-for-all meaning. Use explicit different team identifiers for opposing fixed teams. Do not invent extra human owners for neutral or scripted armies.

For the reproducible two-AI experiment below, use a name formed by appending the decimal slot to `Test`. Set `Human=false`, `Civilian=false`, `Ready=true`, `BadMap=false`, `StartSpot=slot`, `PlayerColor=slot`, `ArmyColor=slot`, `MEAN=1500`, `DEV=500`, `PL=1000`, `NG=100`, `DIV=""`, `Country=""` and `Clan=""`. Supply numeric `Faction` and `Team`. Specify `AIPersonality` for the AI and omit `OwnerID`. For a human the owner is the authenticated or private test owner's decimal identifier as a string. A human requires a corresponding client and command source.

| Identifier set | Exact values |
| --- | --- |
| Base | `easy`, `medium`, `adaptive`, `rush`, `turtle`, `tech`, `random` |
| Enhanced | `adaptivecheat`, `rushcheat`, `turtlecheat`, `techcheat`, `randomcheat` |

These are keys used by the mounted FAF implementation. Reuse that dependency unchanged for this profile. Keep its AI scripts, package order, RNG stream, faction input, path grid, economy and timed choices on the native simulation. Do not implement an approximation that maps several keys to one strategy. The observed list specifies the interface. It does not describe the algorithm of an independent reimplementation of FAF itself. If the external dependency cannot be used, this table alone is insufficient to reproduce AI decisions.

## How the catalog was obtained

The accessor was `server_x64.exe --describe-settings <output> --out <private-folder> /init <path-file>` with sound and telemetry disabled. The first export used T01's reduced reference mounts. The second used only the nine NX2 files. The two sanitized lists were identical, including types, order, defaults and AI keys. The accessor runs the mounted modules through the engine with no selected mods. It uses the default when asked for a preference.

The assessor projected `lobby.globalOpts`, `lobby.teamOptions`, `lobby.AIOpts`, and `ai[*].key`. For object-valued choices, retain their `key`. For scalar choices, retain the scalar itself. Resolve numeric default positions as described above. See `src/server/ServerMain.cpp` under `DescribeSettings` and `tools/cmd/server-host/settings.go` under `rawValue` and `convert`. No stock map in the inventory had a companion options file. Lobby-specific admission, map-specific runtime overrides and combinations of options still require observation.
