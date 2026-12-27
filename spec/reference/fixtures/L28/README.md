# FAF 3840 lobby · process and control boundaries

## Target

A fresh custom game on **FAF revision 3840 with the original game data**,
with at least one unmodified FAF 3840 peer. Both hosting and joining
matter. A replay, an alternative ruleset, a similarly named map, an
engine-only pair and an automatch start cannot establish this target.
Use only approved launch paths with the operator's normal ownership,
eligibility, update and version checks intact.

The [offline conformance test](contract.md) has no
process launcher, socket, sign-in, ICE implementation, account material,
game files or captured traffic. It can disprove a proposed interaction
or confirm the internal consistency of a synthetic example. It cannot
verify a real client, a real peer, a connection, an outcome or permission
to use a service.

The [offline results](findings.md) include the test
command. The project's `spec/reference/rights.md` limits investigation
to authorized access and keeps authorization distinct from technical
compatibility. Keep all protected inputs and any private receipts out
of this handoff.

## Choose the right process

The following describes the public scfa-re source and the screened
project evidence at revision
`3478e1617c8d20e97d5ec1789c58b70ebf759406`. It makes no claim about a
currently deployed client version, adapter, service policy or availability
of a historical queue.

| Path | Lobby and ICE owner | What it would establish |
| --- | --- | --- |
| Ordinary FAF Java client launching its own `ForgedAlliance.exe` | Client owns the lobby connection. Its ICE adapter handles peer links. | The ordinary application path for a supported game. Validate the actual game revision independently. |
| Supplied `scfa-faf-wrap` executable decorator | Same client and adapter | Its selector routes **FAF Develop** to a compatible sibling `main_x64.exe`. Ordinary FAF is forwarded to the original executable. A successful ordinary launch through this decorator can therefore have zero alternate-engine involvement. |
| An approved start of scfa-re `main_x64.exe` on a client-provided legacy adapter | Same control topology | The engine accepts the plain legacy control mode for multiple featured mods. Its ability to accept a switch establishes neither selection by that client nor service admission for FAF 3840. No supported 3840 selection through the supplied decorator was found. |
| scfa-re in-game launcher | Engine owns the lobby connection and native ICE | Separate app interfaces `FafOnline_Host` and `FafOnline_Join`. Verify the loaded featured mod, exact revision and a permitted deployment before treating this as an option. |
| Launcher handoff | External client must implement it. Engine then owns the connection and ICE. | Separate signed-release path. The public integration plan does not establish handoff support in the unchanged Java client for this target. |
| Direct local controller and local UDP peer endpoints | Neither public lobby nor real ICE | Useful next application and peer test. No credential, lobby service or broad networking is needed. |

The decorator normally receives the client-selected executable plus
game arguments. It identifies Develop by its init name or equivalence
with that mod's init, checks the advertised legacy value and, only for
that route, supplies the full init path to the sibling engine. The
original route preserves the game's arguments. The wrapper waits for
the child and propagates its exit status. Record actual child identity
separately from launch intent. Keep the original executable, init,
resources, signatures and settings intact. Do not introduce a different
identity, a substitute decorator, a version override or a startup-check
exception to turn a control into an admission result.

Relevant public files are `docs/FAF_CLIENT_INTEGRATION.md`,
`docs/LEGACY_GPGNET.md`, `docs/LAUNCHER_HANDOFF.md`,
`tools/fafwrap/fafwrap.go`, `tools/cmd/scfa-faf-wrap/main.go` and
`src/moho/app/{MohoVersion.rc,OutsideLaunch.cpp,OnlineLauncher.cpp}`.
The dated integration plan has narrower language than the implementation.
For selection use the wrapper's `Decide` and version resource. For
engine admission use `APP_CheckOutsideLaunch`. The latter treats the
legacy and handoff paths separately. A headless reader, server trial
or server-hosting UI uses different control boundaries.

### The in-game application path

In `src/moho/app/OnlineLauncher.cpp`, `FafOnline_Host` receives a table
with map, title, featured mod and lobby options. `FafOnline_Join` takes
a game UID. The host needs a map. Both require a signed-in lobby,
an idle or failed match state and the appropriate mounted featured mod
(4022–4088). Their return acknowledges the request locally. A service
assignment and an actual match are subsequent events. The separate
`FafOnline_HostServerGame` and `FafOnline_JoinServer` functions concern
another kind of server.

The initial check uses the resolved init's name. Handoff metadata can
supply a missing mod name here (688–701 and 1397–1426). On a later
`game_launch`, `BeginLaunch` compares the actual nonempty resolved
basename against the assignment's expected init name (1112–1136).
A generic `init.lua` that still resolves to that basename could pass
the first check and fail the second. This is a conditional risk in
the reviewed source. It was not observed in a client.

After map preparation and ICE configuration, `StartMatch` creates a
`GameLink`, a separate replay relay and an in-process launcher link
(1170–1235 and 5157–5191). This path has no Java adapter TCP socket.
Its featured-mod checks do not establish the game revision. Use
independent live version evidence even after a successful assignment.

## Distinguish the version fields

The source declares engine patch coverage through 3841 and an oldest
supported value of 3835. The file version, newest supported revision,
replay-tested list, advertised legacy mod and running game revision
answer different questions. None alone identifies an unmodified peer.

A live session normally derives its game version from the mounted game
data. Failure to resolve its version can yield 3835. A replay can use
its recorded revision. A session with a recorded list of simulation
fixes can use that list instead of the revision's defaults. A mixed
session with an established unmodified peer omits that engine-specific
option. Require a fresh live session, the actual approved data and peer
identities and the engine's ordinary version and fix diagnostics.
For this target expect 3840 from game data and the five default fixes
with mask `0x1F` from game version. Reject forced settings or a recorded
substitute. A self-reported label can only corroborate external identity.

See `src/moho/sim/FafGameVersionNumber.h`,
`src/moho/sim/FafGameVersion.cpp` at 159–171, 316–333 and 503–567,
`src/moho/net/MatchLobby.cpp` at 2997–3018 and `docs/PEER_FEATURES.md`.
The first two fixes apply from 3836. Three more apply from 3840.
The next map-edge fix starts at 3841.

## Genuine legacy control flow

1. The approved client handles sign-in, eligibility, featured-mod choice,
   installation, lobby hosting or joining, game assignments and signalling.
   Per seat it establishes two distinct local TCP services on its adapter.
   Client-to-adapter RPC sets the lobby mode and available ICE service
   configuration. The game connects to the other port through the
   launcher-provided `/gpgnet` argument. Its optional saved replay stream
   has a separate destination. It is never a source of lobby commands.
2. `APP_CheckOutsideLaunch` rejects combinations with handoff, native
   networking, rejoin or server-session mode. `CScApp.cpp` at 613–668
   attaches the adapter socket, establishes the UI state and invokes the
   GPGNet frontend. The desktop is the application boundary. A standalone
   simulation library lacks that shell.
3. The socket owner queues its internal connection event. The game sends
   `GameState("Idle")`. The adapter sends `CreateLobby`. Once the provider
   has created the lobby the game sends `GameState("Lobby")`. The game
   and client talk through the adapter. Its RPC notification
   `onGpgNetMessageReceived` carries game messages back to the client.
4. A host's adapter receives `hostGame` and directs the game to host the
   agreed map. A joining player's adapter receives `joinGame` with the
   host name and numeric ID. The host adapter receives `connectToPeer`
   with the joining identity and the offer role. In a larger lobby a
   newcomer offers to previously joined non-host peers. Local adapter
   endpoints replace remote addressing at the game interface. Offer
   roles and ICE signalling stay between adapters and clients. The
   opposite seats' commands have no single cross-socket order.
5. Lobby UDP traffic is a separate state machine. Established links,
   authoritative seats, readiness, frozen launch, executing the same
   simulation and agreeing at every scheduled report require separate
   evidence. During play the game sends native result and end reports.
   A lost socket or a launch message supplies no terminal result.

See `src/moho/net/LauncherLink.cpp` at 802–854, 1018–1062 and
1110–1332, `src/moho/net/Common.cpp` at 735–795,
`docs/LAUNCHER_LINK_MESSAGES.md`, `tools/fafclient/fafclient.go` and
`tools/seat/contract.go`. Those Go tools model the client and pairing
service. They are useful references for message shapes. They are not
the genuine client. The message reference cites a development ruleset.
Tie empirical claims for 3840 to the screened trials separately.

An accepted legacy start sets the engine's "started by FAF client"
indicator even for an independent local controller. See
`src/update/UpdateRules.cpp` at 182–190 and `OutsideLaunch.cpp` at 116.
`OnlineLauncher.cpp` at 745–753 and 4956–4960 uses that indicator to
avoid automatic account resumption and a second lobby session. This
explains the indicator's purpose. It provides no evidence of which
parent started the process and no guarantee of network isolation.

[Interface tests and the next controlled experiment](contract.md) distinguish
what can be checked visually, on the local link and on a permitted service.
A separate [transcript check](transcripts.md) applies the typed interface
to the [L27 observations](../L27/findings.md) without supplying any
missing readiness or service events.
