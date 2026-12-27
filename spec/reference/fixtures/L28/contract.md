# Offline interface tests and a subsequent local trial

## Models and checks

Use three separate representations. A process observation holds only
role, route, eligibility status, verified product category, revision
and local control mode. A launcher event identifies a side, direction,
command and typed arguments. A trial summary carries independent booleans
and counters for the actual peer, session, controls and result. Every
positive offline result is explicitly synthetic. No string can authorize
service contact.

Use only fixed example names, fictional IDs, a screened stock map token
and numeric loopback examples. Encode no personal data, receipt contents,
adapter secrets, server addresses, signalling payloads or gameplay input.
The test reads synthetic bytes only. It must have no listener, client,
native invocation, environment, user path or real game dependency.

Check the in-game application separately using synthetic status labels
and fixed basenames. Distinguish the eligibility check at host or join,
the assignment's second init-name check and the independent revision
check. Reject an unsigned or unexplained handoff, missing identity,
unknown joined mod, occupied session, wrong assignment and absent or
wrong revision. A synthetic handoff with a generic basename must stop
at the second name check even if metadata identifies the requested mod.
No secrets, real sign-in or service response are inputs. An unknown
joined mod is insufficient for this profile even when the native
application would defer checking it until assignment.

### Wire and callback table

Each field in a span is an unsigned little-endian 32-bit byte count and
the bytes it names. A frame is one command span, a 32-bit little-endian
argument count and the tagged arguments. Tag 0 precedes a signed
little-endian 32-bit integer. Tags 1 and 2 precede text and opaque data
spans respectively. No overall length, JSON layer, newline or zero
terminator surrounds the frame. Test partial input at every split and
multiple frames per input. Clean EOF requires no partial frame. A short
field, invalid text, unsupported tag, count or budget is a terminal
error. Do not resynchronize. Use the screened local limits of 64 name
bytes, 16 arguments, 4 MiB per argument, 8 MiB per frame and 32 MiB
pending input. These are local profile limits.

| Direction | Command and types | Effect for the two-seat test |
| --- | --- | --- |
| Game → adapter | GameState T | Idle, Lobby, Launching in that order, once each |
| Adapter → game | CreateLobby I I T I I | Mode 0 custom or 1 auto, game UDP port, local name, numeric ID, flag 1 |
| Adapter → game | HostGame T | Host with the approved map folder. Native syntax also permits no argument, outside this fixed-map example. |
| Adapter → game | JoinGame T T I | Guest receives its local peer endpoint for the host, host name and numeric ID |
| Adapter → game | ConnectToPeer T T I | Host receives its local endpoint for the guest, guest name and numeric ID |
| Game → adapter | EstablishedPeer T | Decimal text ID of the other seat |
| Adapter → game | DisconnectFromPeer I | Remove the remote seat. A loss ends this controlled attempt. |
| Game → adapter | GameResult I T | One-based army ordinal and native result. Require both outcomes at each seat. |
| Game → adapter | GameEnded | No arguments. Retain separately from the result strings. |

I and T mean integer and text. The tests select only these events from
an **already screened synthetic projection**. All other types of real
game notifications, full settings, statistics, seat and launch records
need their own validation. A real adapter must handle them. Do not run
this projection as a traffic proxy or a filter on a real client. The
connection event is local to the socket owner. A synthetic RPC test
checks the distinct offer role and the game-facing argument shape. No
ICE signalling leaves the model.

Check the desktop callback mapping from `LauncherLink.cpp`. The factory
receives mode as a boolean, the UDP protocol, the assigned port, name,
decimal text ID, native traversal object and numeric flag. Both modes
use UDP. HostGame receives the game label and scenario path derived from
the approved folder. JoinGame gains a false flag after the endpoint.
UID arguments at the Lua callback boundary are decimal text. Keep
launcher TCP, game UDP, adapter peer UDP and replay TCP ownership clear.
Neither launcher frames nor adapter RPCs supply an authoritative seat,
human readiness, gameplay action or player result.

Exercise both candidate roles, either cross-socket ordering, both
observed mode values and negative controls. Reject mistaken wrapper
selection, false version claims, an unsupported route, missing consent,
missing original products, wrong mode, non-loopback, unknown peers,
duplicate messages, malformed framing, peer loss, typed-field confusion,
launch before both independent readiness observations, mismatched army
reports, an early stop and an omitted final check. A three-check prefix
or a local success must never become service evidence.

Use a narrow, decisive two-army example with the host as army 1 and
the guest as army 2. Require one victory and one defeat on each side.
The two links may interleave inside each step. Wait for both lobby
directives before acknowledging both peers, both peer acknowledgements
before readiness, both readiness observations before launch and both
launch notifications before recording both simulation starts. These
conservative barriers, the explicit stock folder, the numeric labels,
the lack of a replay service and the chosen outcomes are properties
of this example. They are not general restrictions on game traffic.

## Proposed supervised custom trial

Screened anchors from the project's reference fixtures are
`L01/adapter.md`, `L02/{README.md,ice.md,cases.tsv,events.tsv,reports.tsv}`,
`adapter.md` and `peer.md`. L01 reached a custom lobby with two copies of
the same engine. L02 stock paired the reference engine with the installed
client on `scmp_012`, omitted the engine's private fix list and matched
three checks at beats 0, 50 and 100. An imposed cap and a disconnect
prevented a paired completion. L02's two mixed completions used an
additional map and another provider. Keep all three findings separate.
The historical procedure used an explicit private init for the installed
peer and altered x64 peer-feature settings. It also observed a wildcard
UDP bind on the installed side. Those limitations preclude treating the
earlier controls as untouched client launches or proof of isolation.

[L27](../L27/findings.md) subsequently completed the automatic local
control on the original map with ordinary version negotiation and
the original data on both clients. It retained private launch profiles
and the installed peer's wildcard UDP bind. It did not test the manual
custom lobby or the existing service.

1. Require a permitted, preisolated pair of ordinary desktop game
   processes, externally verified original game data, unmodified FAF
   3840 rules and peer executable, and an identified candidate. Only
   use already authorized inputs. Leave the protected installation
   untouched. If these preconditions or network isolation cannot be
   verified, report the unresolved condition and leave the run unstarted.
   Use separate private working directories, profiles, logs and closed
   recording targets. Keep all version checks, ordinary peer negotiation
   and eligibility decisions intact. No forced fixes, simulated user
   events, shell commands in game traffic or changes to host security.
2. Use an approved **local test controller** with two per-seat loopback
   control TCP endpoints, two distinct game UDP ports and no external
   destination. In the direct control case the endpoint seen by each
   seat is the other local game UDP socket. Verify both binds and actual
   local traffic. A wildcard bind alone is insufficient to show isolation.
   Stop on unexpected destinations, external update attempts, unknown
   traffic, blocked controls or missing identity. No actual client login,
   service, public relay, ICE server or genuine account is involved.
3. First test the custom mode by hosting the same stock map with the
   candidate and joining with the unmodified peer. Reverse the roles
   in a separate fresh attempt. Record the order independently per
   socket, require the actual peer acknowledgements and occupied slots
   on both sides and verify the common roster and settings. Let a human
   operator ready and launch through the normal UI. Use no substitute
   ready or launch event. A separate auto-lobby control could reproduce
   the earlier L02 mode, but has a different acceptance criterion.
4. Record both launches, live version and fix evidence, agreed map,
   rules, seed, roster, owner-to-source assignment, paired checks and
   a normal supervised game result. Include the first three checks, a
   later scheduled check and every scheduled report through the common
   live end. Verify complete paired recordings independently and preserve
   missing coverage, every desync, each ordinary exit and shutdown
   samples. Separate raw private evidence from the screened handoff.
   If only a prefix, an early disconnect, an apparent result or a local
   replay is available, record exactly that level.
5. This can establish only direct local interoperability for the
   tested pair. A later service claim would require the actual authorized
   client selecting the candidate, confirmed revision availability,
   admission, genuine ICE pairing, both roles, completion and observed
   service-side results and replay handling. None is tested here.

The existing `tools/scenarios/2p-legacy-jar.yaml` is an emulated-client
scenario for a different featured mod, with an auto lobby and a time
window. The screened L02 ICE review reports that the two reviewed Java
adapter versions reject loopback host candidates and can contact external
STUN or telemetry destinations even when a server list looks empty.
Do not use that scenario as a private loopback-only test. No conclusion
about unexamined adapter versions follows from that review.
