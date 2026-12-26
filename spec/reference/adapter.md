# Legacy GPGNet adapter

Apply this contract to the game's local control socket. The [peer lobby](peer.md) runs on separate UDP links. The [replay service](replay.md) has its own TCP connection. The existing client owns sign-in, eligibility, matchmaking, ICE and the local endpoints. The game owns the seat configuration, native session and reports.

Paths here refer to `scfa-re` at `3478e1617c8d20e97d5ec1789c58b70ebf759406`. `L` means `src/moho/net/LauncherLink.cpp`. `D` means `docs/LAUNCHER_LINK_MESSAGES.md` and its schema in `docs/launcherlink/gpgnet-messages.schema.json`. D describes a particular adapter and lobby generation. Recheck the deployed combination. Rules marked **policy** are requirements of this replacement under revision 1 `interop.md`, S1, S3, S4 and T6/T9. They can reject inputs that the native library accepts.

## Start and stop

1. **Policy.** Before contact require an authorized local launch, a permitted tuple of peer, adapter, featured mod, patch, map and rules, and isolated game data. Keep a private test tuple separate from any public allowlist. Reject missing admission, incompatible data, duplicate or conflicting flags and unknown execution switches. Expose the actual product and content identity. No automatic fallback into another installation.
2. Use the launcher-supplied `/gpgnet 127.0.0.1:<tcpPort>`. The game connects as a client. Require the assigned loopback address and an explicit decimal port in 1..65535. Keep `/savereplay` separate. Exclude `/scfahandoff`, `/nativenet`, `/rejoin` and `/connectserver`. Also omit `/gpgnetfeatures`, `/rejoinoffer`, native network options and server-specific messages in this profile. Preserve the launcher exit status contract. Do not accept paths or arbitrary console commands as game data.
3. On the desktop path, honor `APP_CheckOutsideLaunch` and `CFG_LegacyGpgNetAllowed`. `StartLegacyGpgNetFromCommandLine` attaches via `LAUNCHLINK_AttachSocket`, sets `ScfaLegacyAdapterLink` and invokes the independent `/lua/multiplayer/gpgnet.lua` module's `CreateUI()`. Initialize the provider before processing callbacks. A failed initialization ends startup.
4. `scfa_sim` omits the desktop launcher and lobby. A host linked only to that target supplies the socket owner, dispatch loop and callbacks below. Use the existing `NET_TCPConnect`, `NET_EncodeSocketCommand` and native typed arguments. Validate frame declarations before calling `NET_ReadSocketCommand` on a bounded complete frame. Keep one ordered input queue and a serialized whole-frame writer. A socket worker must never call gameplay Lua. Process state changes on the host thread. Flush each committed frame. Treat a failed flush as uncertain delivery. Never reconnect to repeat reports.
5. Close once on shutdown. Stop new writes, interrupt blocking reads, join the reader and discard queued events for that match. On a lost link, malformed frame, unauthorized operation or missed configured deadline, invalidate pending readiness, close untransferred peer endpoints and stop live reporting. After transfer, request shutdown through the manager. Keep a partial recording distinct from a completed one. Clean EOF means the peer closed between frames. Only a separately verified terminal result establishes completion.

Sources for steps 1–5 are `docs/LEGACY_GPGNET.md` sections on launch and limits, `src/moho/app/OutsideLaunch.cpp` lines 98–128, `src/moho/app/CScApp.cpp` lines 613–668 and 769–773, `src/sim_sources.cmake` line 61, L lines 367–377, 634–658, 766–855, 1005–1068 and 1112–1158. The supplied decorator normally chooses this engine only for `fafdevelop` and can pass through another executable. Passing the engine's switch check proves neither selection nor account admission. The existing decorator also forwards the supplied init path. **Policy.** Require an approved way to keep the independent mount in effect and verify the actual child image and mounts. Otherwise mark S3 unavailable.

## Byte contract

Use the following grammar. Adjacent fields concatenate. All counts measure bytes except `argc`, which counts arguments. The stream carries no outer frame size, delimiter, JSON envelope, terminator or padding. Numeric fields are little-endian. `I` means signed 32-bit two's complement, `U` unsigned 32-bit, and `B` one byte.

```text
span     = U(n) byte[n]
frame    = span(command) U(argc) arg[argc]
arg      = B(0) I(value) | B(1) span(text) | B(2) span(data)
```

Use `I`, `T` and `D2` for the three argument types below. `F` is I restricted to 0 or 1. `V` is T or I as specified by the field. `UText` is the canonical decimal T rendering of a positive I identity. `EP` is T carrying the exact approved IPv4 address and port separated by a colon. Enforce the numeric bounds before conversion. A numeric T fails an I position. Preserve D2 bytes including zero. `GpgNetSend` maps booleans to F, truncates finite Lua numbers toward zero and sends strings as T. Pass integral in-range numbers. Use native code for D2.

**Policy.** Use exact case-sensitive ASCII command names, well-formed UTF-8 text without embedded NUL and opaque data. D notes Java handling of the literal pairs `/t` and `/n` in text. Do not apply an additional unescape. Verify affected values through the adapter before admitting them. For this profile cap names at 64 bytes, argument count at 16, each span at 4 MiB and the whole encoded frame at 8 MiB. Reject before allocation or arithmetic wrap. Cap the pending queue at 32 MiB and stop on overflow. These are local budgets. Classify a valid larger peer payload as unsupported and record its size.

Buffer until all declared bytes arrive, even across a split length, tag or UTF-8 character. Dispatch complete frames in byte order and retain any partial suffix. Reject zero-length or unknown commands, unsupported tags, count or type mismatches, malformed text, a short final field and out-of-state events. Never scan forward for a plausible next frame. The native reader reserves by advertised size. The desktop dispatcher can log and drop errors. A host must enforce the preceding limits and stop policy before those behaviors can mask an error.

Sources are `src/moho/net/Common.cpp` lines 663–795, `src/moho/net/LauncherLink.h` lines 31–101, L lines 471–530 and 1005–1068, and D sections 1–2.

## Dispatch in order

| Current state | Event | Required action and next state |
| --- | --- | --- |
| Connecting | Local socket connected | Send `GameState(T "Idle")` once. Enter idle. |
| Idle | `CreateLobby(I mode,I port,T name,I uid,I nat)` | Accept mode 0 custom or 1 automatch only with corresponding support. Require an assigned UDP port in 1..65535, nonempty player name, local positive uid and the documented adapter flag 1. Create the provider and verify the bound port. Then send `GameState(T "Lobby")` once. Enter lobby. |
| Lobby | `HostGame()` or `HostGame(T map)` | Enter host staging only once. If present, resolve the folder identifier to the approved scenario. With no argument, defer selection. |
| Lobby | `JoinGame(EP,T hostName,I hostUid)` | Enter guest staging only once. Record the host's distinct identity and endpoint. Establish the host link before trusting its configuration. |
| Staging, including ready | `ConnectToPeer(EP,T name,I uid)` | Add a distinct remote peer at the allocated local adapter port. Invalidate prior readiness. The ICE offer stays in the adapter. |
| Staging, including ready | `DisconnectFromPeer(I uid)` | Remove that connection and its pending seat and readiness. Self removal means ejection. Loss of the host aborts a guest. |
| Lobby or staging | `HasSupcom(I)`, `HasForgedAlliance(I)` | Forward the value to the matching provider callback. The service decides eligibility. |
| While the registered UDP handler lives | `SendNatPacket(EP,D2 bytes)` | Resolve the approved endpoint and pass the bytes to the traversal handler. A missing handler or wrong tag fails. |
| Ready | Valid frozen host launch accepted locally | Coordinate the native launch and send `GameState(T "Launching")` once per process. Enter launching. Verify the order relative to the host's application launch message for the selected revision. |
| Launching | Active native session with validated ownership | Enter playing. Emit no invented state string. |
| Playing | `EjectPlayer(I uid)` | Resolve by owner ID through the active manager. Disconnect if local. Eject the named remote otherwise. An absent client is an error. |
| Playing | Native result or end event | Process the reports below. After end, drain the recording and close. |
| Any | Connect failure, socket close, I/O error, invalid transition or cancellation | Enter terminal state. Apply the stop rules above. |

`Connected`, `ConnectFailed`, `ConnectionShutdown` and `CommunicationError` are local events. Do not accept them from the wire. D lists `Test` for diagnostics. **Policy.** Permit it only on an isolated framing test connection. An application must never give it gameplay authority. Require separate evidence before accepting additional transitions, such as a peer change during loading.

Sources are D sections 3 and 5 and L lines 790–834 and 1015–1446. The stricter sequencing, limits, identity checks and stop behavior are replacement policy.

## Desktop callback boundary

L lines 1183–1368 and `src/lua/LuaObject.h` lines 2783–2811 define these calls. They are functions on the returned module or object with no implicit receiver. They differ from the native lobby methods in [peer.md](peer.md).

| Entry | Arguments in order |
| --- | --- |
| `/lua/multiplayer/onlineprovider.lua` exported `CreateLobby` | Boolean `mode != 0`, literal `"UDP"`, numeric local port, name, UText local ID, traversal userdata, numeric NAT flag. Return a live callback table. Both modes use UDP. |
| `HostGame` | `"GPGNetGame"`, then `"/maps/<map>/<map>_scenario.lua"` or the empty string |
| `JoinGame` | Endpoint, boolean false, host name, UText host ID |
| `ConnectToPeer` | Endpoint, peer name, UText peer ID |
| `DisconnectFromPeer` | UText peer ID |
| `SetHasSupcom`, `SetHasForgedAlliance` | One numeric value each |

Use exact catalog membership before constructing a path. Reject any path separators, traversal, unlisted folder, or file alias in a folder argument. A successful factory must establish the native endpoint before returning. The desktop handler sends the lobby state on return. When using that handler, leave Idle and Lobby to the engine.

For a standalone host, retain a strong owner of the traversal provider for the connector's lifetime. Pass a weak reference to the connector. `SetTraversalHandler` registers or clears the UDP handler. For outbound `SendNatPacket` from the adapter call the registered handler's `ReceivePacket` with address, port, bytes and byte count. In the reverse direction the provider's `ReceivePacket` sends `ProcessNatPacket(EP,D2 bytes)`. Keep unsolicited endpoints outside the authorized adapter allocations. See `src/moho/net/INetNATTraversalProvider.h`, L lines 663–697 and 1375–1405.

## Reports to the adapter

The host alone reports settings. Preserve the staged type and the launch ordering. Do not use a report as a substitute for distributing the actual configuration to peers.

| Message | Source and meaning |
| --- | --- |
| `GameOption(T key,V value)` | Each option set by the host. Ordinary values use the lobby's text token. `RestrictedCategories` is an F for any restriction. `ScenarioFile` is a T path, immediately followed by `Slots` as I counting available standard starts. |
| `PlayerOption(UText owner,T key,V value)` | Human slot. Report I values for `Faction`, `Color` from `PlayerColor`, `Team` and one-based `StartSpot`. A received player edit keeps its own key, including `PlayerColor` or `Ready` as applicable. `Ready` is F. At launch report `Army` as the one-based ordinal over occupied slots. |
| `AIOption(T name,T key,V value)` | Use the unique AI player name in place of a human identity. Preserve the same slot fields. |
| `ClearSlot(I slot)` | Remove the prior occupant of this one-based slot. For a move to observer also report `Team=-1`, `Army=-1` and `StartSpot=-i` for observer index i starting at 1. |
| `GameMods(T "activated",I count)` | Count selected game mods. Only when positive follow with `GameMods(T "uids",T list)` in agreed order, one ASCII space between IDs. |

D section 3 under `GameOption` through `GameMods` documents slots 1..16 and slot-local faction indices during setup. The random index follows the available choices. Resolve random choices to global indices before simulation. Report final slot values after random placement. D notes that fixed placement can skip that second report. Verify exact choices, allowed options, resend order, and tie handling per profile.

Each participating live client emits `GameResult(I army,T result)` once when each reportable army is decided. Use the launch ordinal, never an owner ID, start number or source byte. The documented strings are `victory 10`, `defeat -10` and `draw 0`. Consume the native result event. Never infer victory from disconnect, EOF or score. On the postgame stats sync send `JsonStats(T json)` once. Send `GameEnded()` once on the corresponding end sync. Do not send `GameState("Ended")`. Record event order if these coincide. Never send live reports during offline playback.

Validate the JSON string against D section 4 and its schema definition `JsonStatsPayload`. Its `stats` array uses one-based army order with internal civilian holes represented by null. Each entry needs `name`, `type` equal to `Human` or `AI`, integer `faction`, `general`, `units` and `resources`. Preserve numeric scores and counters, category and blueprint `kills`, `built` and `lost`, fractional resource data and applicable `lowest_health`. Do not fabricate missing statistics. D notes a sparse-object encoding outside that schema. Require a profile observation before supporting that case.

| Conditional traffic | Typed arguments and constraint |
| --- | --- |
| `GameFull`, `Chat`, `Disconnected`, `Rehost` | Respectively no arguments, T text, UText identity, no arguments. Trigger only on matching lobby or UI events. |
| `LaunchStatus`, `EstablishedPeer`, `DisconnectedPeer` | Automatch only. T status in `Connecting`, `Missing local peers`, `Rejoining`, `Ready`, `Ejected`, `Rejected`, `Failed`. Each peer report takes one UText. |
| `TeamkillHappened`, `TeamkillReport` | I whole game seconds, victim ID, T victim name, killer ID, T killer name. Each ID is UText or I zero for no client. The report requires a user action. |
| `BEAT`, `EnforceRating` | I tick and I speed for the first. No arguments for the second. Only relay actual authorized events. |
| `Bottleneck`, `BottleneckCleared` | Four T arguments for the first. Kind in `nothing`, `readiness`, `data`, `ack`, `unknown`, unsigned decimal beat, comma-separated owner IDs and milliseconds with one fractional digit. No arguments for the second. |
| `Desync`, `Stats` | I beat, I army, two T lowercase 32-digit hexadecimal native digests for the first. Preserve the first mismatch and fail the tuple. The second takes T XML only if supplied by the native session. |
| `OperationComplete` | Cooperative mode only, F primary, F secondary and T formatted game time. Outside ordinary competitive play. |

Source for the preceding reports is D sections 3–4 and L lines 225–325. In particular D describes a moderator simulation callback associated with some reports. The adapter bytes do not establish its payload or timing. Verify any resulting recorded commands before claiming simulation compatibility.

## Acceptance evidence

Use [wire-vectors.json](wire-vectors.json) for isolated codec and transition tests. Replay each valid frame in one read, split after every byte in turn, and concatenate consecutive frames without a separator. Compare type tags as well as values. Keep invalid frames out of live connections.

For T6 capture the order of authorized launch, local connects, bind, role, readiness, launch, native tick, result, replay close and adapter close. Check every sent frame and every induced closure. For T9 also record the operator-approved client selection, service admission, actual advertised patch, received options, final results and delivery of the recording in both mixed roles. Omit credentials, personal names and live addresses from the handoff. Missing observations leave the corresponding profile open. The engine documents neither the current service's standalone admission decision nor the full peer application conversation.
