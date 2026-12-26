# Private native peer observations

24 December 2026. The [desktop trial](adapter.md) used two supplied clients and a local adapter with direct loopback UDP endpoints. [Peer events](peer.jsonl) preserve selected event order separately for each process. The line numbers refer to private client logs. No clock aligns the two logs. [Process identities](observations.jsonl) include the SHA-256 digests of those logs.

## Incoming events

| Receiver | Local order in its log |
| --- | --- |
| Host 101 | Report `Disconnected("202")` to adapter. Remove an unknown ID 202. Add peer 202. Establish a connection with status `Pending`. Receive Join for 202. Receive `SetAvailableMods` and then `AddPlayer` from 202. Observe peer 202's established set containing 101. |
| Guest 202 | Establish a connection to 101 with status `Connecting`. Observe peer 101's established set containing 202. Receive `GameInfo`, `CPUBenchmark`, `SlotAssigned`, then a second `CPUBenchmark` from 101. |

The host recorded the first four player reports for 202 immediately after its AddPlayer event, before its established-set event. Its subsequent reports still identified 202 as the second player. The early outgoing Disconnected report alone was insufficient to diagnose a broken connection. An incoming `DisconnectFromPeer(I uid)` would be a different command. The adapter issued none in this trial.

The message names and reported sender IDs are observable. The experiment did not establish field names, types, optional data, required order across directions, direct versus broadcast delivery, benchmark values, or how a client decides that all players are ready. The lack of a launch during this window does not prove that a particular interaction is mandatory. A dedicated, authorized ready and launch observation remains necessary.

## Engine interfaces

In `src/moho/net/MatchLobby.cpp` at the source pin in [the adapter observation](adapter.md), `CMatchLobby::HostGame`, `JoinGame` and `ConnectToPeer` implement the desktop link setup. `ReceiveMessage` dispatches lobby messages. `OnJoin` and `OnWelcome` handle the joining handshake. `OnEstablishedPeers` exposes the sender's current peer set. `OnScriptData` supplies the DataReceived callback for both broadcast and direct messages. These mappings come from the engine interface. The observations above are application event names, not raw transport captures.
