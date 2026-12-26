# Networking and replay contract

## Compatibility layers

Treat account admission, adapter framing, peer lobby, native simulation, and end-of-game reporting as independent checks. A local TCP exchange cannot certify a working multiplayer game. A local two-process game cannot certify admission to the existing service. A reference client with replacement data installed cannot count as an unmodified opponent.

## External lobby

Use the existing client's adapter launch mechanism when the operator permits it. In legacy mode the game connects to the local GPGNet address supplied by that client. Preserve the local port and peer endpoints assigned by the adapter. Do not combine adapter mode with native ICE, rejoin, dedicated-server, or launcher handoff flags. The pinned engine's documented decorator normally selects the development featured mod. Verify selection for each requested target separately. Do not replace another installation's executable, intercept credentials, forge a package revision, or alter an ownership decision.

The socket stream is little-endian. Each command contains a length-prefixed byte name, a count, and typed arguments. Type 0 carries an int32. Type 1 carries length-prefixed text. Type 2 carries length-prefixed binary data. Bound each length, argument count, and accumulated frame. Decode fragmented and coalesced messages. A network read can return a partial UTF-8 sequence. Reject unsupported tags, invalid lengths, premature EOF inside a frame, and unexpected states. Keep binary payloads opaque. Authorize an action only in its current state.

| State | Trigger | Result |
| --- | --- | --- |
| Detached | Accepted local launch, connected adapter | Send `GameState("Idle")` once. |
| Idle | `CreateLobby(mode,port,name,uid,nat)` | Validate the seat and mode, prepare the native endpoint, then send `GameState("Lobby")`. |
| Lobby | `HostGame(map)` or `JoinGame(endpoint,name,uid)` | Enter exactly one role. The host owns the configuration. A guest requests a seat. |
| Staging | `ConnectToPeer`, `DisconnectFromPeer`, lobby data | Maintain distinct peer identities and connections. Revoke stale readiness on a change. |
| Ready | All active peers agree, required links established, host launches | Freeze the configuration and seed. Report `GameState("Launching")` once. |
| Playing | Engine publishes results | Report one `GameResult` per army and one `GameEnded` for the completed live game. |
| Any active state | Shutdown, lost authority, protocol error, or disconnect | Clean up endpoints. Preserve diagnostics. Never invent victory or a completed recording. |

The host reports options, players, AI slots, clears, and mods using `GameOption`, `PlayerOption`, `AIOption`, `ClearSlot`, and `GameMods` with the exact string and integer conventions of the selected revision. Preserve the existing result strings, army numbering, and replay URI where supported. Spectators can change focus but have no army authority. Replays must never generate live service reports. Refer to `docs/LEGACY_GPGNET.md`, `docs/LAUNCHER_LINK_MESSAGES.md`, and `src/moho/net/Common.cpp` at the pinned engine revision.

## Peer agreement

The launcher and the peer lobby have distinct responsibilities. The launcher tells the game whom to contact. Native connections and gameplay messages establish the shared configuration. Use the existing peer lobby protocol for mixed-client tests. Test the host and join roles with an unmodified client without sending it custom handshake extensions. Confirm peer application messages against authorized observations. The C++ transport alone cannot specify all peer Lua message behavior.

On an isolated local network test, the host may distribute the same trusted profile and match description out of band. Both processes must load that world independently, exchange real driver command streams in both directions, and produce their own recordings. A test relay or two front ends connected to one authoritative simulation does not count as two simulations. Keep these tests clearly labeled.

Only the host may change scenario, slots, AI, teams, rules, seed, or launch state. Process self-reported identity through the connection's assigned owner. Reject missing scenarios, content disagreement, mismatched options, a stale ready revision, a duplicate human, too many starts, or an incomplete peer mesh before launch. Resolve observer allocation separately. Do not put a placeholder client into the test roster to hide an absent peer.

Run the engine at the reference's checksum cadence. Preserve the native experiment's inputs, source assignment, tick ordering and recorded checksums. Handle timeouts, pause votes, departure, and resumption as the target revision requires. Abort or flag an observed divergence. Save the earliest divergent beat and the relevant version identifiers locally. Do not upload traces or private game data.

## Replay exchange

Use the engine's native `Replay v1.9` reader and writer for the raw recording. The replay carries the engine version, map identifier, mods, serialized scenario, sources, timeouts, cheat state, army setup, authority, seed, commands, and checksum records. A recording does not carry the terrain, scripts, or the entire unit catalog. Test the FAF container separately, including metadata and compression when observed. Never rename a private format to a native extension.

Before playback, identify the protocol version and required content. Reject missing, oversize, unsupported, truncated, or inconsistent inputs. Do not execute arbitrary code embedded in an imported file. Separate viewer controls and camera from command input. Play each captured file in its producer and the other client. Record every reported checksum, corresponding simulation state, winner, outcome tick, and ordinary termination. Verify the whole time range, including the first and last observations. An unchanged replay whose outcome cannot be reached is a failed or inconclusive test.

Use the engine's headless reader for automatic checks. Capture `--digests`, `--state-digests`, `--disk-trace`, and the end verdict when applicable. The normal recorded checksum period at this revision is 50 beats. A different checksum period prevents a comparison with the recorded values. A zero exit status alone can describe a run that never published `GameEnded`. Require a positive end observation, complete nonempty evidence, no timeout or crash, and no divergence. Compare view-specific digests only under the same focus.

For each version use two reciprocal mixed matches. For each match test both recordings under both clients. Keep the client builds, actual data manifests, lobby transcript without credentials, input sequence, launch record, terminal result and evidence digests. Never substitute upstream results captured with a different game package.
