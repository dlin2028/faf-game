# Peer lobby and lockstep launch

Use the [adapter](adapter.md) for endpoint assignments, native UDP for peer traffic and [replay.md](replay.md) for the command stream. Each player process runs its own simulation. No dedicated server, shared world, rejoin, carried seat or extra peer plugin participates in this profile.

All sources below belong to `scfa-re` at `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Paths starting at `net/`, `sim/` or `misc/` lie under `src/moho/`. M means `net/MatchLobby.cpp`, B means `net/LaunchInfoBuilder.cpp`, R means `src/headless/ReplayRunner.cpp`. **Policy** denotes the replacement's validation under revision 1 S1–S5, `engine.md`, `interop.md` and tests T3, T6, T9 and T10. This appendix identifies the missing peer application facts separately.

## Admission and engine options

Before a live match, verify the selected featured mod, real patch, game data manifest, map revision and allowed options. Pin every test to both executables and the adapter. The engine models game versions 3835 through 3841 inclusive. **Policy.** An absent, malformed, unsupported, conflicting or unverified version bars mixed play. The native data lookup reads `/lua/version.lua` and defaults to 3835 on failure. Check the actual declared revision separately. Never treat a default, a version token or a matching list of identifiers as evidence of compatibility.

Use these settings before the first relevant connection. Record their effective values.

| Setting | Mixed profile |
| --- | --- |
| `sim_FafGameVersion`, `sim_Fix*` | 0 for version selection, -1 for individual fixes. Call `SCFA_BeginSession` once for the launch. Compare its effective version and fixes against the tuple. |
| `net_LobbyPeerFeatures`, `net_PeerFeatures` | 0 for both. The first defaults to 1. Suppress optional native announcements 112 and 58. |
| `net_NativeNet`, `net_RejoinAccept`, `path_FlowField` | 0 for each. Do not request save votes, restore, custom lobby probes or private transport extensions. |
| `GameOptions` | No active `FafFlowFieldPathing` or `FafInstantAssist`. No `ScfaSimFixes` key in an ordinary mixed launch. Do not write an absent key merely to clear it. |
| Native order and simulation checks | Preserve the checks. `net_CheckOrderStreams` defaults to 1 and adds a 16-byte diagnostic to acknowledgements even without feature announcements. Verify receipt on the unchanged peer. Keep those diagnostics distinct from simulation checksums. |

Version-selected fixes accumulate at 3836 for `AimLeadOncePerTick` and `TargetPointCollisionCentre`, at 3840 for `ProjectileImpactBelowZero`, `RefuelUndockAboveMaxHealth` and `ShieldRepair`, and at 3841 for `ProjectileMapEdgeCollision`. Use engine behavior for their interaction. A recorded `Options.ScfaSimFixes` list selects fixes by name instead. Reject unknown names, unavailable capabilities and any conflict with the supported profile. Do not strip a recording's fields.

Sources are `sim/FafGameVersionNumber.h` lines 11–12, `sim/FafGameVersion.cpp` lines 159–172, 207–226, 284–332 and 508–565, `docs/SWITCHES.md` under game versions, `docs/PEER_FEATURES.md`, M lines 987–1055 and 2977–3018, `net/NetConVars.cpp` lines 34–46, `net/MatchLobbyPeerFeatures.cpp` lines 406–436, `net/PeerFeatures.cpp` lines 172–200, `net/CClientBase.cpp` lines 281–291 and `net/CommandStreamCheck.h` lines 18–47.

## Establish links

Choose exactly one owner for the peer lobby. `src/sim_sources.cmake` line 61 excludes the desktop lobby and launcher link from `scfa_sim`. A standalone host uses the connector and roster interfaces below. The desktop path delegates these steps to `CMatchLobby`.

### Desktop Lua calls

Call global `InternalCreateLobby(class,"UDP",port,maxConnections,name,uidText,natProvider)`. Require a live object and the assigned port from `GetLocalPort()`. A missing provider changes discovery and peer admission behavior. `maxConnections` limits established remote peers at the host. Include observers in the planned capacity. Preserve the returned object for the whole staging phase. All method signatures below omit their implicit receiver.

| Method | Contract |
| --- | --- |
| `HostGame()`, `JoinGame(endpoint,name,uidText)` | Choose once. The map and observer choice belong to the provider. Pass the real host identity in adapter mode. |
| `ConnectToPeer(endpoint,name,uidText)`, `DisconnectFromPeer(uidText)` | Apply assigned links. Never add the local ID or add an existing ID twice. |
| `GetLocalPlayerID()`, `GetLocalPlayerName()`, `GetLocalPort()` | Decimal text ID, normalized name, numeric port or nil. Desktop reports nil for port 65535 or after connector transfer. |
| `GetPeers()`, `GetPeer(uidText)` | One-based sequence or individual record, nil for an absent ID. Keys include `name`, `id` as decimal text, `status`, numeric `ping` and `quiet`, and `establishedPeers` as a one-based list of decimal IDs. `features` is conditional. |
| `BroadcastData(table)`, `SendData(uidText,table)` | Use established links only. Expect `DataReceived(table)` at the receiver. |
| `EjectPeer(uidText,reason)` | Host only. Disconnect the named remote peer and invalidate its seat. |
| `LaunchGame(config)`, `Destroy()` | Launch once after validation. Destroy the lobby once it no longer owns the session links or on abandonment. |

Handle `Hosting()`, `ConnectionToHostEstablished(localId,newLocalName,hostId)`, `EstablishedPeers(peerId,ids)`, `DataReceived(table)`, `PeerDisconnected(name,id)`, `SystemMessage(message)`, `ConnectionFailed(reason)`, `Ejected(reason)`, `LaunchFailed(reason)` and `GameLaunched()`. Resolve ID arguments as decimal text. A callback can destroy the lobby. Stop touching it immediately upon destruction. `GameLaunched` precedes `WLD_BeginSession` and establishes no active tick.

Sources are M lines 325–404, 660–745, 807–899, 1057–1067, 1236–1266, 1408–1503, 1563–1590, 1720–1904, 1927–2064, 2100–2253, 2270–2457, 2575–2618, 2692–2736, 2771–2781, 2808–2914 and 2970–3156, `net/SPeer.cpp` function `ToLua`, and `net/Common.cpp` lines 148–180.

### Standalone connector

1. Call `NET_MakeUDPConnector(port,weakProvider)` and verify `GetLocalPort()`. Bind the live adapter traversal provider described in [adapter.md](adapter.md). Use native UDP reliability and packet handling. Do not implement packet acknowledgements or compression in game data.
2. Set the lobby event with `SelectEvent`. Establish the expected remote identity and endpoint before dispatch. The guest calls `Connect` for the host. The host uses `Accept` for an assigned guest, regardless of ID order. Between guests, the higher numeric ID calls `Connect` and the lower calls `Accept`. Both receive an `INetConnection`. Use `PushReceiver` with `MSGTYPE_MatchLobbyBase` and `MSGTYPE_MatchLobbyEnd` for connection events. Subscribe to `MSGTYPE_MatchLobbyMsgStart` through the exclusive `MSGTYPE_MatchLobbyMsgEnd` on connection establishment.
3. During staging, process pending addresses via `FindNextAddress` and `Reject` unsolicited connections. Pump `Pull` for receive events. Use `INetConnection::Write(CMessage)` and the connector's normal send service. After changes publish the established peer list through established links. Complete or abandon the current callback before changing owners. Never retain a borrowed message pointer.
4. During removal, detach the old link from its identity before handling new data. Use `ScheduleDestroy` for discarded connections. Loss of the host connection ends guest staging. In adapter mode the native lobby can reestablish a non-host link in the same direction after an established link drops. Clear prior readiness and require current membership confirmation. A launcher removal cancels retry. On abandonment remove event notification, detach all receiver linkages, call `Push()` and then `Destroy()` on the owned connector. Release the lobby event after detaching it.

Sources are `net/Common.cpp` function `NET_MakeUDPConnector`, `net/INetConnector.h`, `net/INetConnection.h`, `net/NetMessageRanges.h`, `net/CNetUDPConnector.cpp` functions `Connect`, `Accept`, `Reject`, `Pull`, `Push` and `Entry`, and M lines 347–404, 1057–1255, 1451–1496, 2621–2686, 2742–2803 and 2839–2863.

### Native lobby messages

`CMessage` has an unsigned type byte and a little-endian unsigned 16-bit total size including those three bytes. Require size 3..65535. The following describes the logical message inside the native connection. A single UDP datagram need not equal one message. `Z` means bytes terminated by one NUL. `I` is a little-endian signed 32-bit integer. `U16` and `U32` are unsigned little-endian integers. Keep user IDs positive in this profile.

| Type | Body and effect |
| --- | --- |
| 100 Join | `Z name, I requestedUid`. The connecting side goes from Connecting to Connected on local event 201 and sends Join. The accepting side goes from Pending to WaitingJoin on 201. Only then accept Join. Use the connection's assigned ID. |
| 101 Rejected | `Z reason`. Only the host link may reject a guest. At capacity the host sends `LobbyFull` and closes the new link. |
| 102 Welcome | Host sends `Z hostName, I hostUid, I assignedUid, Z acceptedName, I hostedTime`. A non-host acceptor sends an empty body. The acceptor establishes on valid Join. The connector establishes on Welcome while Connected. Require the host and local IDs to match the adapter. Adopt the host-confirmed local name. |
| 103 NewPeer, 104 DeletePeer | LAN host announcements only for this contract. NewPeer carries `Z name, U32 address, U16 port, I uid`. DeletePeer carries `I uid`. Only the host can send them. Never use these to add unapproved adapter endpoints or delete the host. |
| 105 EstablishedPeers | Zero or more I peer IDs followed by I -1. This replaces the sender's set. M writes all peer entries when dirty and broadcasts only to established links. A list alone cannot establish a link. |
| 106 BroadcastScriptData, 107 DirectScriptData | One native SCR table. The former goes to all established peers. The latter goes to one ID. Both invoke the same receive callback. |
| 110, 111, 112 | LAN discovery request, LAN discovery response, optional engine announcement. Do not originate these in this profile. |
| 200, 201, 202, 203 | Local transport events for connect failure, connection made, loss with error, loss at EOF. Never emit them as application messages. Check the expected connection and phase for every event. |

Host `HostGame` samples `hostedTime` once as the session seed. Preserve all 32 bits from the host's Welcome. Pass that same signed value to `BuildLaunchInfo`. Do not pick another seed at launch. M normalizes player names to at most 24 bytes and resolves case-insensitive conflicts with decimal suffixes. **Policy.** In the standalone profile require representable, nonempty, unique names without truncation or unintended changes. Use IDs for ownership. Require every participant's own links to be Established and every reported peer set to agree with current membership excluding its sender.

Sources are `net/CMessage.h` lines 89–166, `net/MatchLobbyMsg.h`, `net/SPeer.cpp` function `SendInfoTo`, and M lines 434–503, 558–862, 1096–1138, 1269–1327, 2788–2899 and 3054–3059.

## Shared SCR values

Use `LuaPlus::LuaObject::ToByteStream` and `SCR_FromByteStream` with a bounded stream and the correct Lua state. For a stored launch value use `moho::SCR_ToString`. That result is binary. Ensure full serialization succeeded before accepting it. Do not interpret bytes as source. Little-endian numbers use IEEE 754 binary32.

| Hex tag | Payload |
| --- | --- |
| `00` | One binary32 number |
| `01` | One Z string |
| `02` | Nil, no payload |
| `03` | One byte, 00 false or 01 true on write |
| `04` | Repeated key then value, each a complete tagged value. End with `05`. Empty table is `04 05`. |
| `05` | Table terminator only where another key could start |

**Policy.** Require an acyclic tree of admitted fields and representable values. For configuration tables accept only named keys or explicitly indexed integer keys. Reject duplicate keys, nil keys or values, nonfinite numbers, embedded string NUL, invalid booleans, nesting beyond 256 tables, unencodable members, unexpected trailing data and mismatched types. Verify exact integer round trips. Store owner IDs as decimal text. Preserve native traversal and field creation order. The decoder can skip excess depth and the encoder can omit members. Validate before loss is possible. Do not use the local-trust decoder for imported bytes.

Sources are `src/lua/LuaObjectClasses.inl` lines 2109–2165, 2214–2295 and 2450–2574, `src/moho/lua/CScrLuaObjectFactory.cpp` lines 861–874 and M lines 865–899 and 2865–2899.

## Application messages and authority

In `DataReceived` the engine replaces `SenderID` and `SenderName` using the connection. Unresolved senders can obtain the fallback ID `"0"`. Reject that ID, unknown links and stale generations. The sender may propose only changes allowed for its own seat. The host owns map, roster, AI, settings and launch. Keep a local generation of the whole configuration and topology. Invalidate prior readiness on any substantive change. Do not invent a wire generation field. Freeze the approved configuration before launch. A second launch or mutation after freeze fails.

The engine's server-side parsers recognize these fields. They supply **partial evidence** for the peer application protocol. They do not establish complete messages, required keys, addressing or sequence for an unchanged peer.

| Top-level `Type` string | Recognized fields and bounds |
| --- | --- |
| `AddPlayer` | `PlayerOptions` table. The organized server permits `PlayerName`, `OwnerID`, `Human`, `PlayerColor`, `Faction`, `PlayerClan`, `PL`, `NG`, `MEAN`, `DEV`, `Country`, `Version`, `GameType`, `Commit`, `Ready`. This is a filter, never a reason to fabricate fields. |
| `PlayerOptions` | Integer `Slot`, table `Options`. A readiness update uses boolean `Options.Ready`. Validate a request against the sender's assigned slot. |
| `SlotAssigned`, `SlotMove` | Host seat update. Parse `Options.OwnerID` and the integer `Slot` or `NewSlot` respectively. |
| `GameInfo` | Host snapshot with `GameInfo.PlayerOptions[slot]` and `GameInfo.GameOptions`. |
| `GameOptions` | Host option changes under `Options`. |
| Other observed names | `PublicChat`, `PrivateChat`, `CPUBenchmark`, `SetAvailableMods`, `MissingMap`, `MovePlayer`, `RequestColor`, `RequestConvertToObserver`, `RequestConvertToPlayer`. Body contracts remain open. |

Sources are M lines 865–899, `src/server/RoomScriptData.h` lines 60–90, `src/server/RoomScriptData.cpp` lines 248–418, `src/server/ServerMain.cpp` lines 2353–2370 and 2439–2455, `docs/SWITCHES.md` under `MatchLobbyControl` and `docs/LAUNCHER_LINK_MESSAGES.md` under `PlayerOption`.

**Open for mixed launch.** Obtain an authorized, redacted event trace for each role and supported custom or automatch profile. Start at the initial host Welcome. Include join, roster snapshot, seat change, mod availability, map rejection, observer conversion, ready, unready, disconnect, replacement, random assignment and final launch. For each event record sequence, sender role, destination set, type 106 or 107, field paths, scalar types, required versus absent keys, resulting state and relative order against adapter traffic. Determine the complete launch envelope, version comparison, retries, deadlines and authority on resumption. Verify each inferred dependency by changing one action on a private fixture. Admit only reviewed field contracts. Never guess a launch table or ask an unchanged peer to understand a private handshake. T6 may use a shared fixture out of band for local testing. T9 remains open without the actual exchange.

## Launch and ownership

Build a fresh config in the launch data state. The desktop route calls `LaunchGame(config)` once. The standalone equivalent uses `CLaunchRoster(localUid,acceptedName,remotes)` with one `SLaunchClient` per established remote. Supply the confirmed numeric uid and name. Leave index and source unassigned. Use `BuildLaunchInfo(config,roster,hostedTime,true,state)` with an empty carry plan.

| Input | Required interpretation |
| --- | --- |
| `GameOptions` | `ScenarioFile` is an approved VFS scenario. The builder places the table in `ScenarioInfo.Options`. `CheatsEnabled` enables only on the exact string `"true"`. A multiplayer `Timeouts` string parses to a signed integer, default -1 if absent. Validate the entire string before conversion. `GameSpeed` selects fast as 4 or adjustable as 0 with adjustment enabled, case insensitive. Default is fixed 0. |
| `GameMods` | Preserve the agreed native table and ordering. Empty means no mods. Reject unavailable requirements before loading. |
| `PlayerOptions` | Table keyed by unique one-based start slot. Require each occupied slot in range. Supply text `PlayerName`, boolean `Human`, integer `StartSpot`, `Faction`, `Team`, `PlayerColor` and profile fields including AI personality. A human needs `OwnerID` as canonical decimal text. Match the actual seat allocation. |
| `Observers` | Agreed ordered table of distinct human identities with `OwnerID` and `PlayerName`. Use an empty table if none. Each observer receives a client and source with timeout budget 0 in multiplayer and no army authority. |

Use the builder's output, with these invariants.

1. Resolve `ScenarioInfo.map`. Read the armies of the first team named `FFA` in `Configurations.standard.teams`, ignoring the case of the team name. Stop at the end of that team. The builder writes the matching slot's `ArmyName` into each setup, then orders occupied slots numerically. Reject missing starts and an empty player table before the engine can supply a default. When `CivilianAlliance` exists as text other than `none` ignoring case, append the space-separated `Configurations.standard.customprops.ExtraArmies` in order as nonhuman civilians.
2. Walk humans in that order, then observers in native traversal order. Each first-seen owner receives the next zero-based client index and source. AI and civilian armies create neither. Reject repeated owners, a missing local participant, an unassigned or nonexistent peer and any disagreement between occupied and expected starts. The builder can create a placeholder for a missing owner. Disallow that path. Respect at most 256 client indices, 255 sources numbered 0..254 and 255 serialized armies. Apply the profile's smaller roster limits.
3. `mStrVec[i]` holds the SCR setup of zero-based army i. `mArmyLaunchInfo[i].mUnitSources` contains its authorized human source or the empty set. `mCommandSources.mOriginalSource` is the local human's zero-based army ordinal, or -1. `localSourceId` is the actual command source. Preserve the distinction after an AI or an empty slot. Use returned `clientCount`, `localClientIndex`, `localSourceId`, `mapName`, `launchInfo` and `roster.Remotes()`.
4. Reject every exception or non-null `failure`, including an empty failure string for an unreadable scenario, `NoConfig`, `StartSpots` or `CarriedPlayers`. Discard partially assigned roster and config objects after failure. Require a new agreement before retry.

Sources are B lines 29–46, 129–146, 175–268 and 275–511, `net/LaunchInfoBuilder.h` lines 86–167, and M lines 3054–3095 and 3179–3243.

## Transfer and play

1. On the standalone route detach the lobby event with `SelectEvent(nullptr)`. Call `CLIENT_CreateClientManager(clientCount,connector,speed,adjustable)` using `ReadLaunchSpeed`. Transfer connector ownership once. Install a host-owned `IClientMgrUIInterface` via `SetUIInterface` for disconnect, ejection, chat, rate, bottleneck and order disagreement events. Keep it alive until the manager stops.
2. Create the local client with `CreateLocalClient(name,localClientIndex,localUid,localSourceId)`. Remove both lobby receiver ranges from each established connection. Give each to `CreateNetClient(name,clientIndex,uid,commandSource,connection)` exactly once. Stop pumping those links in the lobby. Fail instead of creating a null or ejected participant.
3. In `SWldSessionInfo` set `mIsBeingRecorded=true`, `mIsReplay=false`, `mIsMultiplayer=true`, `mSourceId=localSourceId`, and attach the returned map name, launch info and manager. Load via `LoadSessionScenario`, `SCFA_BeginSession(false,SCFA_SessionScenarioText(session))`, the world loader and `CompleteSessionLaunchInfo`. Set network pacing. Open the native recording before driver creation. Transfer the manager and recording stream once to `SIM_CreateDriver(manager,recording,launchInfo,sourceId)`. Clear the session's manager pointer on transfer.
4. Pump `Dispatch()` and drain `HasSyncData()` with `GetSyncData`. Own and release each returned packet once. After applying the first packet call the manager's `Cleanup()` once. Despite the name, this sends Ready. Continue pumping. Once `IsEveryoneReady()` holds, call `DecrementOutstandingRequestsAndSignal()` once to release the initial wait. Keep this driver barrier separate from lobby readiness.
5. Issue through the driver only. Each source's authority derives from its connection and the live army source sets. A new command ID must have the active source in the high byte and be unused. Reject UI attempts to set a source, issue as an observer or affect another owner's units without authority. Let the manager order client input by client index and emit the merged advance. Never sort by arrival time.
6. Distinguish a completed result, an ordinary driver stop and a peer departure. Monitor the first native mismatch and stop claiming compatibility on any divergence. For an orderly local exit use the native disconnect path. A remote EndGame cannot terminate everyone. On teardown call `ShutDown`, drain remaining packets, release session state, rules and map, then release the driver. Preserve valid prior recordings on any failure.

Sources are M lines 3097–3156, `net/CClientManagerImpl.h` lines 210–282, `net/IClientMgrUIInterface.h`, `net/CClientManagerImpl.cpp` lines 1018–1037, 1449–1487 and 1589–1601, `net/CNetClient.cpp` lines 122–157, `net/CClientBase.cpp` lines 531–710, `sim/SimCommands.cpp` lines 87–164, `sim/SimDriver.cpp` lines 1226–1250, and R lines 594–655, 1022–1055, 1232–1300, 1413–1438, 1467–1479 and 1680–1696.

### Native control records and pause behavior

The manager owns these `CMessage` records. Use them to classify traces. Keep them out of the recorded command stream.

| Type | Payload |
| --- | --- |
| 50 Ack | One client index byte and a 32-bit queued beat. The native order check can append 16 bytes. |
| 51 Dispatched, 52 Available | One I beat each |
| 53 Ready | Empty |
| 54 Eject | Target index byte and I last held beat. The sender is the requester. |
| 55 ReceiveChat | Remaining bytes go to the UI with sender identity. |
| 56 AdjustSimSpeed | I clock, I requested rate. Adjustable games only. |
| 57 IntParam | One I rate |
| 58 PeerFeatures | Optional native extension, omitted here |

`RequestPause` accepts a valid source while unpaused. Budget 0 denies, a positive budget spends one, a negative budget is unlimited. A valid source can resume. Single step requires a valid source and an existing pause. A paused beat need not advance a simulation tick. Termination of the pausing source resumes play. On disconnect let the manager decide the ejection beat and emit source termination in order. Never reassign an army by UI inference. Higher-level voting, loss rules and AI takeover remain profile observations.

Sources are `net/EClientMsg.h`, `net/CClientBase.cpp` lines 233–458 and 531–569, `sim/SimDriver.cpp` lines 1822–1857, `sim/SimChecksum.inl` lines 211–260, `sim/SimTick.cpp` lines 1588–1631 and `sim/SimCommands.cpp` lines 87–121. See [wire-vectors.json](wire-vectors.json) for synthetic byte and ownership cases.
