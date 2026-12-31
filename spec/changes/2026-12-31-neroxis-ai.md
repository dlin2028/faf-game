# T531 · Full AI matches on a generated map

Use [Syrtis Plateau](../reference/fixtures/T525/README.md) in
the [standalone Player](2026-12-31-neroxis-desktop.md) and in a
separately prepared reference environment. The engine and the
[server and reader tools](../reference/fixtures/T289/providers.tsv)
stay pinned. The reference uses the ordinary generated field from
the existing vault and its own providers. The candidate uses the
relocated Player with no extra map mounted. Do not add raw game
content or the reference environment to Player.

## Inputs

* Supply the exact field and scenario paths from T525. Admit the
  complete dotted generator name only at the registered path with
  four seats. Keep existing Atlas checks and reject a changed spelling,
  alias, version, capacity, name or extra revision suffix.
* Use the [match serializer](../../tools/match.mjs), all 33 typed
  defaults, no mods or observers, match seed 4165, and a safety
  limit of 28,000 beats. Supply exactly Test1 at start 1, UEF
  faction 1, team 2, rushcheat and Test2 at start 2, Cybran
  faction 3, team 3, easy. Close starts 3 and 4. Keep the
  scenario's extra army rules. Run a second case with only the
  NoRushOption string changed from Off to 1. Inspect beats 599,
  600 and 601 as well as the full trace.
* Preserve the server's input bytes and hash. Use a fresh isolated
  profile, home, scratch and vault per process. Run the pinned
  server at speed 10, suppress sound and telemetry, and make the
  complete native recording and per-beat and check streams. Keep
  every attempt. A cap, timeout or missing report cannot establish
  a complete match.

## Acceptance

Compare terrain and army declarations including unused starts,
extra army options, recorded player order, match seed and effective
rules. Measure civilian and result rows separately. Retain every
active player, team, victory condition and timed result. Require
two active builders, natural termination and a complete native
recording at advance EOF. Validate independent writer and reader
artifacts before and after playback. Check the actual ordered
mounts, scenario identity, accessed files and registration order.
Keep missing reads, unexpected file sources and fault counts.

Compare every shared live beat from zero to the terminal beat,
each scheduled report at multiples of 50, recorded commands,
outcomes decoded from Sync and result data. List shutdown tails
separately. Diagnose the earliest difference by entity and operation
before varying the setup. A discrepancy in a cap or tail stays
visible even if outcomes agree. Keep the independent reproduction,
reference control and cross-reader results separate. This headless
test supplies no evidence of authenticated lobby admission.

## Measured army handling

Both server recordings declare one FFA team with ARMY_1 through
ARMY_4 in that order. With civilian alliance enemy, the string of
extra armies is exactly `ARMY_17 NEUTRAL_CIVILIAN`. Preserve the
space. After both occupied AI entries, append two entries with these
names in order, consecutive zero-based IDs, no sources, Human false,
Civilian true, Ready false, PlayerName civilian, empty AIPersonality,
StartSpot 1, ArmyColor and PlayerColor 1, Faction 5, Team 1 and no
OwnerID. Match the setup keys as well as their values. A swapped
name, missing army, new source or wrong civilian flag must fail.

Count all four entries at reader startup. Only the two commanded
AIs have server statistics and results. Do not fabricate results
for the civilians or count them as builders. Keep historical Atlas
checks. Other civilian options need their own observations. A
failed admission before this distinction may be reviewed from
the original immutable launch, files and replay identities.
