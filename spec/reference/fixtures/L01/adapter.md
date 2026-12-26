# Private desktop adapter observation

24 December 2026. One custom lobby reached two occupied seats. Neither process entered a verified game. The result is positive evidence for part of T6 only. S3, T9 and T10 remain open.

## Test identity

Both Windows processes used the same supplied `main_x64.exe`, SHA-256 `b074f963a9d15526df9679a5c7c9a1cc852396aa3f5eaed4b6979df8ce28ea3e`. Each reported game type `FAF`, version `3840` and game commit `d0f37b8a19aa1e6986edbe009a43652a25b37ab6` in its runtime log. These are declarations. This observation did not inspect the packages or establish the executable's build provenance. Engine source references use `3478e1617c8d20e97d5ec1789c58b70ebf759406`.

The test adapter listened on two local TCP ports. Each client used the supplied reference init file, its own new preferences, cache, log, recording target and working directory, and `SCFA_NET_LOCAL_ADDRESS=127.0.0.1`. The test requested windowed 1024 by 768 and disabled sound, telemetry, bug reports and Steam. The adapter checked each owning process's established TCP connection and exact UDP binding on loopback before issuing its role commands. These checks sampled the IPv4 endpoints. They did not capture every packet. The endpoints given to both native clients were the other client's bound loopback UDP port. There was no account, public game, relay, service discovery or ICE negotiation in this procedure.

## Observed wire conversation

[Adapter frames](adapter.jsonl) and [process events](events.jsonl) share a one-based index. Times are rounded milliseconds since the adapter script began, sampled on enqueue, decode or process observation. They include task scheduling and file I/O. Within one TCP stream the frame order is exact. Across streams the index gives the order seen by the observer. `I` is wire tag 0, signed int32. `T` is tag 1, a length-prefixed text field. Placeholders replace private names, addresses and allocated ports. The type column preserves each original tag.

| Index | Source and destination | Observed event |
| --- | --- | --- |
| 3–5 | Host and adapter | The host sent `GameState(T "Idle")`. The adapter sent `CreateLobby(I 0, I port, T name, I 101, I 1)`. The host sent `GameState(T "Lobby")`. |
| 8 | Adapter to host | `HostGame(T "scmp_009")` |
| 9–43 | Host to adapter | 33 options, then `GameOption(T "ScenarioFile", T "/maps/scmp_009/scmp_009_scenario.lua")`, then `GameOption(T "Slots", I 8)`. The only integer among the 33 option values was `AllowObservers=0`. Preserve the case and text representation of the other 32 in the transcript. |
| 44–65 | Host to adapter | Twice, four `PlayerOption(T "101", T key, I value)` frames in the order Faction, Color, Team, StartSpot, all 1. Each set was followed by `ClearSlot(I slot)` for slots 2 through 8 in ascending order. |
| 68–70 | Guest and adapter | The same Idle, CreateLobby and Lobby exchange with its own port and name and integer ID 202. |
| 73–74 | Adapter to host, then guest | `ConnectToPeer(T guestEndpoint, T guestName, I 202)`, then `JoinGame(T hostEndpoint, T hostName, I 101)`. |
| 75 | Host to adapter | `Disconnected(T "202")`. The peer subsequently joined and occupied a slot. See [peer observations](peer.md). |
| 76–79 | Host to adapter | Four `PlayerOption` frames for text ID `"202"` with integer values Faction 1, Color 2, Team 1 and StartSpot 2. |
| 80–93 | Host to adapter | Both sets of four player fields, in slot order, then clears for slots 3 through 8. |
| 94 | Observer | The observation window closed 12,022 ms after queuing JoinGame. During staging the guest sent only Idle and Lobby. Neither client sent Launching, GameResult or GameEnded. |

This sequence was sufficient for this trial. It does not establish which messages are necessary in every launch. No UI action supplied readiness or started the game. The adapter did not inject either event. There was no observed live seed, authoritative gameplay tick, match result or output at either requested replay path. A logged startup simulation benchmark is separate from a played game.

## Shutdown and failed attempt

The observer ended the guest socket's write side and requested normal window closure. It repeated this for the host after the guest stopped. Both client logs recorded launcher EOF. Both normal close requests returned true but neither process exited within eight seconds. The supervisor terminated only the two spawned children. Each exited with code -1. The two supervisor zeros only describe cleanup. Another eight player fields and six slot clears arrived on the host stream after the observation window. The transcript marks these 14 frames as shutdown traffic. No clean end was observed.

A preliminary host-only run also reached Idle and Lobby. Its endpoint check halted before HostGame and the child timed out on close. The original guard rejected any row whose address was not exactly loopback and did not record the offending row. A separate loopback socket reproduced a Windows `Bound` reservation with unspecified addresses and remote port zero alongside the established connection. The second run disregarded only this reservation class and required the established loopback connection and UDP port. The preliminary failure is retained separately from the paired observation.

## Engine interfaces

The following function names identify the applicable C++ path. The experiment observed wire traffic, socket bindings and logs. It did not trace individual function calls.

* `src/moho/app/OutsideLaunch.cpp`, `APP_CheckOutsideLaunch`, and `CScApp.cpp`, `StartLegacyGpgNetFromCommandLine`, distinguish a legacy adapter start and attach the TCP launcher link.
* `src/moho/net/LauncherLink.cpp`, `CLauncherLink::PullTask`, `Connected`, `CreateLobby`, `HostGame`, `ConnectToPeer` and `JoinGame` define command dispatch. The provider receives decimal text IDs after dispatch. The wire uses integer IDs on those three incoming identity-bearing commands.
* `src/moho/net/Common.cpp`, `NET_TestLocalAddress` and `NET_MakeUDPConnector`, define the process-local bind setting. `NET_EncodeSocketCommand` and `NET_ReadSocketCommand` define the frame representation.
* `src/moho/app/WSupComFrame.cpp`, `WSupComFrame::OnCloseWindow`, requests the escape dialog when the window is not iconized. This provides a possible explanation for the close timeout. No dialog was inspected.
