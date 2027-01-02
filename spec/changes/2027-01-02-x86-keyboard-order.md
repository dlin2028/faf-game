# T762 · Keyboard-only order from the local 32-bit peer

The [T688 attempts](../reference/fixtures/T688/README.md) reached score
but supplied no Move from the original desktop. Entering Move mode
still required a ground target. Isolate that dependency with one
selection shortcut and one immediate order, without moving or
clicking the pointer. This is a local input-path test. It does not
establish a normal service match or prove the peer can move.

## Controlled pair

Use the verified [T688 setup](2027-01-01-local-orders.md), including
its original sim-129 Player installation and installed unmodified
32-bit peer, with the same Neroxis field, seat settings, authority,
version selection, mounts, ordered inputs and native capture controls.
This retains the previous Player build to change one input path at a
time. Recheck the sealed identities before and after each run. Use
fresh, process-specific profiles, output and loopback ports. Preserve
endpoint, settings, disk, memory and time guards and all failed
attempts. Never send a system-wide key, alter foreground focus or
cursor position, edit either installation or contact a service.

Retain the x64 Player's ordinary move and deliberate delayed finish.
The specification review of the default 3840 controls identified
comma as commander selection and S as an immediate Stop. No target
click is required. Use the T688 verified 32-bit session window, first
the logical game view and then the frame in separate launches. Verify
process identity, window ownership and the client area before each
message. If selection is ambiguous, send nothing. Keep the peer as
guest while testing both routes. If one works, test the same route
with the peer hosting.

After play starts and the normal landing interval, send comma down
and up, then S down and up, only to that verified window. Use the
local key-message path from T688, allow only these two keys and
reject any other message or destination. Record the offsets in
milliseconds from the session start. Delivery alone does not prove
the game handled a key. No mouse motion, targeting click, foreground
change or injected code is part of this test.

## Decision rule

Read both unedited native recordings. Preserve the typed header,
ordered authority, both reporters at every scheduled check through
end, Player Move and Player self-destruct checks. Require exact
command-region equality, ordered events, both scores and natural
exits. Identify each non-startup command by opcode, source, entity,
type, prior advances and offset. Compare every state and check on
both clean headless providers, including each reader's results
and end beat.

Credit a peer order only for a native IssueCommand (opcode 12)
with type Stop (1), issued by the 32-bit seat on just its own
commander. That is entity 0 for host, 1048576 for guest. Reject
additional targets, wrong ownership, duplicates or an order after
the finish. No Move or position change is required of a stopped
unit. A click, queued key, callback, pause, startup Resume or
successful process exit cannot fill the order requirement. If
the peer supplies no order, preserve that failure separately even
when the usual Player-only comparison passes. A missing command
cannot distinguish keyboard filtering from selection, bindings
or suppression of a redundant Stop. Do not change the earlier
profiles to make the test pass.

## Recorded shape and independent check

The first two view runs carried clearQueue 1, no target, no secondary
target, no blueprint, empty cells and a null object. Preserve both
native command IDs and offsets. Add a dedicated `compareSyrtisStop`
check accepting host and guest file bytes, the positive reader end
and Player role. Verify the intact record sequence. Require exactly
one such peer Stop and the original one-seat Player Move and finish
conditions. Allow either order between Move and Stop. Keep the
original one-Move and two-Move profiles separate. A passing result
authorizes no automatic playback.
