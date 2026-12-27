# L44. Does a third player complete the custom room?

[L36](../L36/findings.md) exercised a host and one guest. Adding a
second guest introduces a connection between the guests. Test each
installation as host in a three-way rotation. This exercises a local
controller on one PC. No public service, account, original installation,
original map or unmodified FAF opponent participates.

## Site and isolation

Use three independent installations of the same [sim-34 build](../../../reproduction/sim-34.md)
with [native negotiation](../../../changes/2026-12-27-launcher.md).
Require the [L36](../L36/method.md) manifest, 6,500 files per installation,
engine and nine FAF packages before and after every attempt. Use
[Tufa Spurs](../../../atlas/fields.tsv), 512 cells, three start slots
in order 1, 2, 3. Do not add maps, mods or rules. Record unexpected
files, including keys temporarily generated during desktop playback.
Preserve every failed attempt and its inputs.

* Require an idle engine desktop. Use the normal executable and the
  same local menu switch, hidden diagnostic input and 1920 × 1080
  window as L36. Use fresh private profiles, recording files, caches
  and logs. Enable [per-beat logging](../L37/method.md) with retention
  in a separate empty directory for every logged process. Preserve
  accessibility settings. Never drive another window or an existing
  session. Use the local replay plan only for a closed local recording.
* Check the actual `-ShowPlan` with `-AdapterPort` and
  `-NativeNegotiation`. Use mode zero and no automatic seat,
  login, benchmark substitution, feature, fix or version override.
  Bind only to 127.0.0.1. Allocate three local TCP listeners and
  three distinct [game UDP ports](../../peer.md) from 1024 through 65534
  excluding 15000. Limit each listener to its own client. Verify the accepted connections
  against the owned processes. Sample their network endpoints and
  stop the owned group on unexpected use. These samples cannot
  exclude unobserved connections. Keep the private session and
  [service admission](../L33/method.md#admission-for-a-service-comparison)
  separate.
* Use a 240 second wall limit per desktop. Set a simulation safety
  stop at [game tick 560](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/CWldSessionCore.cpp#L1899-L1910)
  and record whether it fires. Request normal application
  exit through the private input. If stopped, record any close
  request, forced termination, incomplete stream or surviving process.
  A stop or missing evidence fails that stage. Keep diagnostic output
  private and publish only screened measurements.

## Connect the three players

Use H for host, A for the first guest and B for the second guest.
Assign numeric IDs 101, 202 and 303 to H, A and B in that order.
Keep the local test name with the installation. Use the first
rotation below. On a completed and verified exchange advance to the
next rotation. Do not fill a gap with a different attempt.

| Rotation | H | A | B |
| --- | --- | --- | --- |
| 1 | North | South | East |
| 2 | South | East | North |
| 3 | East | North | South |

1. On each client's Idle frame send `CreateLobby(0, port, name, id, 1)`
   using that client's UDP port, name and ID. Await its Lobby frame
   and both actual endpoints. On H send `HostGame("relay_tufa_spurs.v0001")`.
   Require the exact scenario option, three slots and H at start 1.
   Bring both guests to Lobby before introducing them to H.
2. Use the same remote triple for each subsequent frame, the string
   `127.0.0.1:port`, remote test name and remote integer ID.
   Send H `ConnectToPeer(A)`, then A `JoinGame(H)`. Confirm the host
   reports A at start 2 before introducing B. Send H `ConnectToPeer(B)`,
   B `JoinGame(H)`, A `ConnectToPeer(B)` and B `ConnectToPeer(A)`.
   Send no further controller frames. Distinguish send order, receipt
   on individual sockets, engine log order and actual establishment.
   Check the entries for all six local and remote pairs.
3. The [creator](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/net/MatchLobby.cpp#L2628-L2653)
   should accept on H. A should accept B. After
   [joining](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/net/MatchLobby.cpp#L2846-L2858),
   B should initiate the connection to lower ID A. Check the
   [controller dispatch](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/net/LauncherLink.cpp#L1216-L1311).
   The [virtual room](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/server/RoomSignaller.cpp#L123-L144)
   cannot establish this outcome. Retain all disconnects. Separate a
   removal of an unrecognized ID immediately before adding it from
   loss of an established link. No self, duplicate or unknown peer.
4. As in L36 start each local ready delay on `GameFull`. Verify
   each real link precedes readiness, including peer name, ID,
   address and establishment. Require both remote engine feature
   declarations on each client. Check H receives both guest Ready
   frames and all three distinct assignments. Require the actual
   ready flags in all three recordings. Wait for three Launching
   events. Keep separate the earlier 3841 speed probe, any reported
   failure and the actual game with rules 3840 and mask `0x1F`.

## Play and compare

Wait 9,200 ms after the lobby trigger before Escape. Wait 2,400 ms,
move to (1452, 1000), wait 400 ms and click to ready. On H wait
7,400 ms more, move to (1700, 1000) and click launch after 650 ms.
After each client's own diplomacy load wait 7,850 ms before moving
to (800, 422). Press after 300 ms and drag via (896, 489), (985, 544)
and (1088, 620), releasing there. Use 150 ms per move and before
release. After 1,200 ms move to (1212, 552) on H or (726, 583) on
A and B. After another 500 ms right click only on H.

On B wait 4,475 ms and on A wait 13,475 ms before Ctrl+K for the
ordinary delayed commander self-destruct. Request exit 50,400 ms
after the move click on H, 44,000 ms after Ctrl+K on B and 35,000 ms
after Ctrl+K on A. Record game ticks independently of these delays.
The recorded stream determines the order. Expect one move by H,
then requests from B and A. Predict B and A defeated, H victorious.
Require each client to report all three results, statistics and
game end before exit. Compare assigned sides and recorded choices
to the actual setup. Do not inject an event, command or result
through the controller.

1. Pin all closed recordings before playback. Compare typed headers
   including seed, options, fixes, armies, sources and owners. Require
   the exact field, no mod, cheats off, three humans and free-for-all.
   Keep physical header differences separate. Verify all command bytes
   through the final Advance and compare sender, recipients, subjects,
   delay and ownership of both guest requests. Require source order
   0, 1, 2 each cycle and one Advance of one. Keep the actual
   position and prior Advance count of every report. Validate all
   callback shapes and flag unsupported messages. Expect the public
   [two-player inspector](../L34/method.md) to reject the third source.
   Preserve that rejection. Private diagnostic decoding grants no
   playback authority.
2. Play each known writer's untouched recording on the next installation
   in H, A, B, H order. Run one independent logged headless read on
   that opposite installation for each writer at focus −1. Require
   clean closure, 5,334 registrations in the same order, matching
   state, update, Sync and computed check histories across readers
   through native Sync game end. Count every additional row, delivery
   delay, repeated message, missing value and post-end change.
   Distinguish direct results from echoed events and score receipt.
   Compare statistics by field with the [L42](../L42/findings.md)
   observations as a separate prediction. Recheck all input identities.
3. Apply [L37](../L37/method.md) to the three live streams,
   three desktop replays and three independent reads. Compare every
   closed beat log byte for byte from zero through end. Preserve the
   first difference by stream, later tails and incomplete files.
   At every multiple of 50 through end require each writer to carry
   one matching report per source. Require agreement with each live,
   playback and computed check. Count extra reports separately.
   Never infer full state equality from a log or zero off-schedule
   checksum. Preserve every failed observation. Stop the rotation
   on unresolved identity, setup, command, check or outcome differences.

Require independent recounts. Reject a swapped guest ID, missing
guest link, premature launch, changed authority, second command
attributed to the same guest, absent report, altered intervening beat
and post-end value counted as live. A success applies only to the
observed local traffic and the logged fields. It cannot satisfy
the service and opposite-client requirements of [S3 and S5](../../../GOAL.md).
