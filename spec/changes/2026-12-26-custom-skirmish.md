# Set up an explicit local skirmish

Implement this as an additional route for the existing Windows installer,
[map picker](2026-12-26-field-picker.md) and Play.ps1. It uses the
[observed native launcher](../reference/fixtures/P01/observations.md).
Keep quick play, menu, recording and network routes independent.
The module supplies ordinary input to the engine. It must never simulate
a tick, change a peer, overwrite a companion file or inject a command
from user input.

## Player choices

The picker retains the current quick play button and offers a separate
custom game action for the selected map. Open a secondary setup view with
that field's title, preview and numbered starts, one row per available
seat in scenario order, and controls to choose the human start, each
player's faction, team, AI personality and closed seats. The printed
number denotes the army label on the preview, not a row index. The first
declared seat is the default player with the previous quick play faction.
Default to one opponent in the next seat, adaptive AI, on a different
team. Leave additional seats closed. Permit one to seven opponents
within capacity. Allow teammates, free-for-all and opposing fixed teams.
A fixed team has a numeric code of 2 through 9. Code 1 means free-for-all.
Provide clear names for the four factions and all twelve AI identifiers.
Make boosted opponents distinguishable. No player name input is needed.

Offer an optional seed, the explicit choices below, a return action that
starts nothing and a start action. Show a useful message in place if
the choices are invalid. Keep existing search, preview, LAN and quick
launch working. Test an eight-seat map, the descending start order,
a gap between occupied seats, both extremes of the controls, invalid
configurations and keyboard cancellation. No external service, installer,
extra runtime or background program is required by this route.

## Public script interface

Accept `-Map ID -Roster LIST` with optional `-Seed N` and `-Rules LIST`.
The normal inspection, bounded test, display size and frame capture
parameters apply. Return mode Skirmish on `-ShowPlan`. Refuse to combine
this mode with faction override, network, replay, menu or check.
Require a valid selected scenario. The order in the roster is precisely
the scenario's declared list, one entry per available seat separated by
commas. A dash marks a closed seat. Other entries have three fields
separated by a colon, in order role, numeric faction (1 UEF, 2 Aeon,
3 Cybran, 4 Seraphim), team code. A role is `human` or one exact T01
AI key. Require exactly one human and at least one opponent on another
team or in free-for-all. Seed range is 1 through 16777215 for exact
binary32 representation. With no seed supplied, leave RandomSeed unset
and let the native engine choose. Use only ASCII and canonical spellings,
including the case of every identifier. Do not accept extra delimiters,
signs, zero padding or whitespace in the two lists.

```powershell
.\Play.ps1 -Map relay_ember_terraces -Roster 'human:1:2,-,adaptive:3:3,rush:4:3' -Rules 'UnitCap=250,Score=yes' -Seed 34177
.\Play.ps1 -Map evening_locks -Roster 'easy:4:3,-,-,-,human:3:2,-,-,-' -Seed 10393
```

The installed file `skirmish.json` contains format 1, revision 3840,
the full ordered `options` and `ai` lists of
[T01](../reference/fixtures/T01/settings.json), and `editable`, an
ordered list of the following keys. Pin it like fields.json in the
installation manifest. Check it when opening custom setup and when
planning a match. Build the user-state module from the same catalog.

```text
Share UnitCap ShareUnitCap FogOfWar Victory GameSpeed CivilianAlliance
RevealCivilians PrebuiltUnits NoRushOption Score ManualUnitShare
FafInstantAssist TeamLock TeamShareOverflow CheatMult BuildMult TMLRandom
LandExpansionsAllowed NavalExpansionsAllowed OmniCheat
```

Begin with the 33 defaults. If present, rules are a comma-separated
list of distinct key=value pairs. Require exact spelling and a listed
string value. Only editable keys may appear. Preserve every value's type.
All other keys stay at default, including disabled player cheats, fixed
spawns and no automatic balancing. Offline setup has no matchmaking,
online rank, random map picker, observer or disconnect policy controls.
Economy multipliers and omniscience are AI options. Individual personalities
may ignore them. Do not infer a gameplay effect from the transmitted value.

## Encoding and invocation

Generate and install `content/field/session.lua` under the provider.
Use a fixed user command and a single separate argument. The command
contains exactly `LUA import('/field/session.lua').Start()`. Pass it as
the value of `/con`. Use `/fieldsetup` for the following ASCII argument.
Do not pass /map, /seed, /faction or any network or lobby command.
All character positions following the literal lower-case prefix `s1`
are fixed-width decimal digits, padded on the left with zeros.

| Width | Meaning |
| ---: | --- |
| 2 | One-based scenario index in manifest order, 01 through 61 |
| 8 | Requested seed, or zero for engine choice |
| 4 per seat | Two digits for the role, then one for faction and one for team |
| 2 per option | One-based index into that T01 key's values in T01 order |

Use `0000` for closed, role 01 for human, and 02 through 13 for AI in
the given order. Reject malformed codes, wrong lengths, altered defaults
outside the editable list and invalid combinations before making a call.
The module reads the value with GetCommandLineArg, parses data only,
looks up a path from its built-in generated scenario table and imports
its ScenarioInfo. Require the declared army order and terrain to agree
with the installed field. No filesystem path, expression, player name,
Lua source or target command comes from that argument.

Set the scenario's Options to the decoded 33 typed fields plus ScenarioFile.
Let the engine choose its simulation fixes. Form a dense teamInfo array
with the human first, then AI in declared order, skipping closed seats.
Read ArmyName from the scenario by the originally declared seat index.
Use that same index for StartSpot, PlayerColor and ArmyColor. Human is
a boolean. Use West and the empty personality for the player and a
unique CPU name based on seat index with the exact AI key for each
opponent. Include numeric Team and Faction, Ready true and Civilian
false. Submit the selected scenarioInfo, teamInfo, empty scenarioMods,
playerName West, createReplay true and optional numeric RandomSeed to
LaunchSinglePlayerSession once. Use the same isolated profile and
recording path as ordinary desktop play.

## Proof before handoff

Use the CLI and GUI on the assembled directory and verify their plans
agree. Test strict rejection of extra fields and attempts to introduce
unlisted sources. Exercise every option entry, team limit and AI token
in the planner. Prove actual execution on the native game, control by
the right player and correct data in the recorded header, including an
unusual ordering, typed settings and evidence of AI action. Check
playback separately. A transmitted value and a bounded match do not
establish all outcomes or FAF 3840 interoperability.
