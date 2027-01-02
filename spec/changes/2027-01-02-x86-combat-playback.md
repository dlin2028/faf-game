# T760 · Local x86 playback of both Syrtis combat recordings

Use the installed 32-bit FAF 3840 peer from
[T754](2027-01-02-x86-two-seat-playback.md) to read two
[T757](2027-01-02-syrtis-combat.md) games sequentially on the same
computer. The peer did not participate in either live game. This is
a local replay test. It cannot establish S3 or S5.

## Inputs

1. Use the untouched Player host recording of unlogged m51, then the
   untouched Player guest recording of unlogged m52. Preserve both
   writers from each game. A logged pilot can test the measurement
   procedure offline but cannot replace either input.
2. Check the private writer receipts, Player and original-data mounts,
   match seed, ordered sources, both moves, original five fixes, field
   identity, role, command bytes and all scheduled reports with the
   T757 `syrtis-combat` rules. Require ordinary completion on both
   live seats. Bind the length, SHA-256 and header identity of each
   file to that game's clean comparison. Verify the sealed inputs
   again before and after playback. Never convert or repair a file.
3. Recompute the expected end and ordered results using each native
   file with each of the two clean headless providers. Require the
   four readings to agree with each other and with the two live
   observers. Keep the order within a beat from the ordered Sync
   events. Sorting the final army table loses this information.
   Record both army IDs, outcomes and beats separately. In particular,
   two defeats are two defeats. Do not predict a victor or turn
   mutual losses into a draw.

## Playback

Use [T688](2027-01-01-local-orders.md) and
[T530](../reference/fixtures/T530/procedure.md) safeguards. Check
the private installed executable and its isolated runtime, the
existing vault directory for Syrtis Plateau and all 23 search paths
in order. Use a fresh workspace for every attempt and retain each
failure and its stage. Keep writable preferences, caches, temporary
files and logs separate. Check resources, transient desktop flags,
process ownership and endpoints. No launcher, account, update,
service, network destination, global input, altered installation,
manual map transfer or simulation override.

Use the ordinary local replay path with the T754 process-local
monitor. Permit a positive end below 6,000 beats. Allow 90 seconds
for startup plus 0.20 seconds per independently observed beat for
playback. Preserve normal speed. Request ordinary closure only
after score, game end and the whole-second display reaching the
expected duration, with the T754 minimum elapsed-time guard.
A timeout, forced closure or zero exit status alone cannot pass.

## Measurements

Require normal version and map loading, both observers' exact ordered
result streams and end events, score receipt, completion, unchanged
recordings and ordinary exit. Record the actual reader, writer,
runtime, map, mounts, version and selected fixes where exposed.
Reject a swapped input, changed identity, wrong map or mount order,
reversed result order even at the same beat, missing end or forced
exit. Check the comparison against a previous complete x86 desktop
log and controlled omissions or changes before using the protocol.

Distinguish rejection, explicit desync, result disagreement, guard
failure and missing observations. Report the first unequal field
and beat where known. Mark unexposed state digests, checks, ordered
views, fix selection and result or end beats unavailable on x86.
Never substitute the x64 observations or a whole-second clock for
those measurements. Keep raw profiles, binaries and captures private.
