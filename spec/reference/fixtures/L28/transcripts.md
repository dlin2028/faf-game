# Checking the actual L27 control messages

## Scope

Use both screened [event lists](../L27/events.tsv) and their [existing
verification](../L27/evidence.test.mjs). They describe two completed
local games. No raw packets, credentials or private profiles belong
in the handoff. Do not turn an observed launch into an inferred
readiness event or manufacture any missing evidence.

## Procedure

1. Partition the events by the role of the x64 client. Preserve
   sequence and direction. Validate both directions of the two
   controller connections. Exclude only the separately verified
   process observations and private statistics bodies from the typed
   message projection. Check that every statistics body is represented
   by its redacted length in the source.
2. Map each local port placeholder to its own fictional port. Resolve
   each peer address to the opposite role's fictional port. Preserve
   all remaining public values. Translate the dash for an empty type
   list to an empty string. Keep text and integer payloads distinct.
   Reject unrecognized placeholders, commands or identifiers.
3. Check the two CreateLobby calls, the host's map, the guest's
   JoinGame, the host's ConnectToPeer and both acknowledgements
   against the [callback contract](contract.md). Require the recorded
   phases, both complete sets of results and both terminal messages
   in each trial. Check listener and peer identities separately.
4. Encode just the typed public values using the documented
   little-endian integer and UTF-8 fields. Round-trip the four
   one-way streams separately, including split packets. These are
   **synthetic serializations** of screened observations. Real TCP
   chunks and timing cannot be recovered from the event list.
5. Preserve mode 1 as an automatic local controller trial. Report
   whether either mode 0, independent readiness, an authorized
   client launch or a genuine service match was measured. No amount
   of synthetic framing evidence can supply one of those observations.

## Result

Both roles passed the [transcript checks](transcripts.test.mjs).
From 60 rows, the earlier [L27 test](../L27/evidence.test.mjs)
accounts for 18 process observations and validates the surrounding
matches. Four rows contain only a statistics length. The other 38
messages round-trip as eight directional streams. Each game's host
received three directives and the guest received two. Both emitted
seven projected messages each.

Every CreateLobby request used mode 1. The only observed assignments
came from the local controller. Both clients reported two results
and an end. There is no separate human-ready event, application
assignment receipt or service result. The local evidence leaves
the actual custom lobby, service admission, ICE path and standalone
data agreement open.

Run `node --test 'spec/reference/fixtures/L27/*.test.mjs' 'spec/reference/fixtures/L28/*.test.mjs'`
from the repository root. The synthetic projection rejects the
tested role, type, endpoint, result, mode and framing changes. The
public data cannot reconstruct a real packet capture.
