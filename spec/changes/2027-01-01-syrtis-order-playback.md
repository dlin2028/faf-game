# T752 · Controlled Syrtis replay with commander moves

The first [T688](../reference/fixtures/T688/README.md) host recording
for M02 reaches an unexpected command at raw byte 5,446 in the
existing syrtis-peer reader. That profile still rejects movement.
Use this separate comparison for [T744](2027-01-01-seven-fields-132.md)
and retain the previous checks and fixtures.

~~~powershell
node tools/compare-replay.mjs syrtis-orders 435 host one-seat GAME.scfareplay PLAYER INDEPENDENT NEW_FOLDER
~~~

After the producer supply the positive decimal end beat from a
separate verified reader, Player role (host or guest) and movement
scope (one-seat or two-seat), then the same four paths. Reject
missing, signed, padded or nonintegral beats and values over 2,147,483,647.
Apply the original local drive and ownership restrictions. Keep
the existing five-argument interface for all older producers.

## Input

Accept only raw Advance-terminated FAF 3840 peer recordings on the
named Syrtis Plateau field. Require the controlled two-source roster,
settings, starts, extra armies, opening sequence and game-version
fixes used by T688. Apply the same source, callback, position, queue,
order ID, timestamp and finishing rules as the paired validator.
Admit one replacing ground move per issuing commander. In one-seat
mode only Player can move. In two-seat mode both commanders must
move to distinct horizontal positions. Player alone must issue
self-destruct after the moves and before the declared end. Reject
an unsupported command at its original offset. Keep all existing
report digest, ordering and completeness checks for both sources
through the declared end. The last recorded advance may follow it
by at most 98 beats. Never infer the end from the last report.

## Result

Retain the declared end, role and scope in the comparison receipt
and reject a different actual end on either reader. Preserve the
native single-writer bytes, both sources, offsets and the command
digest. Match the state, scheduled checks, Sync, lanes and registry
with both existing T688 readers on both retained pairs. Confirm
that each writer still joins its counterpart with the paired
validator. Compare every result and end. An individual recording
cannot establish a matching pair or live motion by itself.

Test the two issuing roles, both scopes, wrong role, wrong scope,
one missing move or report, late and foreign orders, wrong terrain,
unverified end and an untouched self-destruct-only recording. Use
the same instrument-free launches for both new profiles. Keep any
later negotiated variant distinct from the T688 settings.
