# L09 · Responses to a local Join

The [resumed trials](../L03/resumed.tsv) used one installed vanilla peer and one experimental scfa-re peer with only the Join number changed under [specific conditions](../L03/resume.md). Every host logged receipt of Join and allocated a player number. In each direction, both guests stopped at two unhandled response types. Neither loopback nor reference mounts resolved these responses. All eight processes exited normally with unchanged accessibility checks. No results establish a common version, map, full lobby or session.

## Field comparison

Retain all L03 conditions. Restrict the private observer to the test guest and its named local UDP endpoint. Link the earlier experimental Join object unchanged for observation. Add a read-only comparison at the receiving connection, after complete framing and before the ordinary listener. Do not install a handler or change a reply at this stage. Record only type number, payload length, match or mismatch of named public fields and order. No addresses, clock values, credentials, names from other sessions or raw data enter the report. Include a scfa-re host control with unmodified public numbers and verify both response shapes.

The two independent hypotheses come from `src/moho/net/MatchLobby.cpp` in the [pinned engine](../../peer.md).

- `PeerJoined` writes a Welcome (102) with a NUL-terminated host name, little endian signed 32-bit host and guest lobby numbers, a NUL-terminated confirmed guest name and a 32-bit hosted time. `OnWelcome` consumes these fields. In the fixed two-person L03 test the host is North, the guest South, and the first allocations are 0 then 1. Require exactly 24 bytes and fixed positions. The last four bytes are an opaque per-game value. Their meaning cannot be proved by size. Test 132 against this shape.
- `PushTask` and `OnEstablishedPeers` exchange a sequence of 32-bit lobby numbers followed by signed −1. In this two-person topology, the first host report lists only its guest. Require the exact 8-byte sequence for 1 then −1. Separately identify empty and different lists as failures of this expectation. Test 137 against this shape. Do not infer a translation rule for neighboring message numbers.
- Test all fixed fields and truncations with synthetic controls before native observation. A truncated clock, missing terminator, extra data, reversed assignment or wrong fixture fails. Enforce a known message type independently of the length. Distinguish absent, unexpected and duplicate replies.

## Decision

Only a confirmed layout and role permits a second, explicitly scoped message-number experiment. Preserve each byte following the type, all policy checks and the original engine receiver. Require the ordinary welcome event and ensuing peer-list event before attributing successful transport. Stop on an unknown reply, refusal, version or content mismatch. Keep game initiation outside this test. Follow the [handoff rules](../../rights.md) for new evidence.
