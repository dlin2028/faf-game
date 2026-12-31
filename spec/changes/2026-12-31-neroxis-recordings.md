# T603 · Select and compare local Neroxis recordings

The T533 host and T539, T541 and T602 AI writers record the generated
map ID as the scenario name. The Player catalog uses a display title.
The older comparison tool rejected both the name and the start slots,
including for a two-player match. It also imposed eight army records
on Ten. Correct selection before changing playback behavior.

## Inputs and identities

Use the exact registered fields in [T600](2026-12-31-seven-fields-118.md)
and earlier verified Syrtis profiles. Recognize both Player and
Independent by full manifest SHA-256, keeping their editions distinct.
Verify the actual inventory before and after playback. Require the
case-sensitive generated ID in the recording and its registered title,
capacity, ID and path in the catalog. Check all paths under
`/maps/ID/` against the stem ID with the measured suffixes .scmap,
_scenario.lua, _save.lua and _script.lua. Join the map recipe's
seven relative files, sizes and SHA-256 values to the installation
under `content`. Compare all seven in recipe order. Reject an
unregistered Neroxis terrain or variant, partial matches, duplicates,
extra files in the map folder, wrong names, aliases or missing inputs.
Old nongenerated fields retain their previous four-file checks.

## Rosters and authority

Use the observed native roster, without editing the file. Ten's
recording has twelve army records and one source. Six has eight
and one. The T533 host has four and two. Validated players come first,
indexed from zero, with distinct numbered starts one through the
field's capacity and names ARMY_ followed by the actual start.
Check integer factions 1 to 4, teams 1 through 9, positive
player color equal to army color and false Civilian. The last two records in order are ARMY_17 and
NEUTRAL_CIVILIAN. Both are civilian, nonhuman and uncontrolled,
named civilian, with start 1, faction 5, team 1, color 1 and empty
AI personality, Ready false, ArmyColor 1 and no OwnerID. Preserve both and their IDs for native load counts,
digest checks and event validation. Require results only for the
numbered players. An extra result for a civilian, a missing result,
a missing report or an early stop cannot pass.

For the local AI profile require 2 to the actual field capacity
in players, a single server command source numbered zero with budget
minus one, ready nonhumans with a T01 personality, player
color equal to the one-based number, no owner or controllers and the
observed complete 3840 fixes list. Accept the one source selection,
single-beat advances and reports. Reject orders under this profile.

Add a separate `syrtis-peer` interpretation for the controlled T533
pair on Plateau. Keep peer owner checks and require two humans, two
matching named sources in slot order, no AI personality, matching numbered
controllers and timeout budgets. Require the T533 option shape
with no explicit ScfaSimFixes. Keep the recorded raw container and
final Advance. The observed ToggleSelfDestruct selects entity zero
on source zero for owner one with noDelay false. ModeratorEvent has
From equal to the one-based source number and a nonempty message
without a selection. Reject an empty or changed commander selection,
wrong owner, duplicate controller, AI controller or unrecognized
callback. Do not infer an effective feature mask. The ordinary
native-peer, LAN and other existing interpretations remain distinct.

## Replay launch evidence

Both initial sim-118 reads of the local T533 host file reported
`3840 (replay), sim fixes 0x1F (game version)`. Require exactly
that origin and mask on this controlled profile, along with the
existing pinned engine, data commit and ordered package checks.
Ten's AI recording instead reported
`3840 (replay), sim fixes 0x1F (the launch's record)`. Keep that
exact check for other profiles. Reject duplicate version reports,
a missing or changed mask, or the other origin, even when both
readers agree. Retain the initial comparison as incomplete because
its registry fixture was also missing from the comparison tool.
Neither replay observation establishes the live negotiated mask.

## Verification

Keep the native command stream and source reporting unaltered.
Compare all states through game end, scheduled checks and their
source coverage, ordered game results, terminal beat and subsequent
samples separately. Validate actual source count and total army
count on each reader. Verify both readers before and after, and
keep command and file hashes. Report script faults independently.
Test a valid full field, swapped literal paths, the wrong variant,
a civilian with a controller, malformed or missing civilian rows,
an out-of-bound or duplicate playable start and changed authority.
Recheck the actual local host and both current installations.
This is a local comparison tool. Public lobby evidence, original
installation isolation and complete live state coverage remain
separate requirements.
