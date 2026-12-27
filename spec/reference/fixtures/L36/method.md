# L36. Host and join through the custom controller room

The [local adapter control](../L33/method.md) reached a custom lobby
on one client and automatic matches on two. Can two local, ordinary
scfa-re clients join the same **custom** room, ready both human seats,
launch through the room and finish? Test both host directions separately.
This excludes an external service, sign-in, ordinary FAF peer and
stock data. The experiment cannot establish service admission.

## Preconditions

Use the same two relocated native-launcher sim-34 packages, public
[launcher contract](../../../changes/2026-12-27-launcher.md) and
untouched desktop program. Check all installed files before and after
the test. Use the authored two-seat Silence Ridge field, no mod,
no override of game version, features or simulation fixes and no
simulated benchmark. Both controller listeners and game endpoints
must use 127.0.0.1. Keep the [L33 controls](../L33/method.md).
Use new private profiles, caches, recordings and logs for each role.
Only run on an idle desktop engine. Keep accessibility preferences
unchanged. Stop both owned clients on unexpected network activity.
Use no external input or automation on a user's windows.

Use the exact local negotiation plan without an automatic seat
on either role. Allow the [local menu selection](../L35/method.md)
as a documented fixed desktop switch in both diagnostic processes
to skip the online front end. Use 1920 × 1080 windowed for the
[L06 input coordinates](../L06/host.steps) in private diagnostic
sessions. Control only these hidden processes through the engine's
built-in test input. Capture private diagnostic frames of the lobby
if necessary. Keep all frames and personal data out of the handoff.
A launch using automatic allocation is ineligible for this test.

## Event sequence

1. On Idle, issue CreateLobby with mode 0, the assigned UDP port
   and distinct positive test ID per role. Require the actual Lobby
   events and assigned TCP and UDP endpoints. Then send HostGame
   on the host. Require the field and its options. Verify the second
   client in its own lobby before ConnectToPeer and JoinGame.
2. Require peer establishment on each side. Observe actual seat
   assignment, map, factions, team values and ready controls. Use the
   local lobby controls to dismiss the changelog, set readiness
   and launch. Wait for the peer before launch. Never issue a
   synthetic ready or launch event on the controller, inject a
   result, or alter the game scripts or stored files. Keep a failed
   attempt if a click does not have the predicted effect.
3. Require a Launching event for each side and gameplay on the
   selected map. Use the same ordinary first-seat move and second-seat
   commander self-destruct as the automatic control, observing the
   actual source and unit. Record both independent controller results,
   statistics and game-end events before closing either process.
4. For an eligible pair apply the [L34](../L34/method.md) two-writer
   receipt, command, opposite-installation and headless comparisons.
   Report different settings or commands even when game ends match.
   Never expand the accepted parser to accommodate an unrecognized
   file within this series. Distinguish observation from admission.
   Keep all recordings closed and unchanged.

## Decision

Require both peers to host once, a seat on both sides before each
launch, the same declared setup within each pair, both ordinary
commands, the same results and no reported mismatch. Check the full
stored report set against independently computed values and require
matching terminal results on both opposite installations. Preserve
failed setup, observer, command and delivery evidence separately.
A successful automatic start, absence of a warning, TCP sampling or
playback alone cannot certify a custom live match. Missing live
state traces leave live state identity unverified.
