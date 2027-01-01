# T695 · Preserve report order within a seat

Follow the native order check in [the replay comparator](../../tools/replay/comparison.mjs)
for the [local two-seat controller](2027-01-01-local-orders.md).
Read each stored report at its actual position in the command stream.
Before sorting or grouping, require its beat to be strictly greater
than that seat's last reported beat. Keep a separate previous beat
for each seat. Different seats may interleave. Preserve the existing
checks of digests, scheduled beats, current advance count and maximum
lag. Include a report scheduled exactly on the final completed beat.

Use synthetic pairs with equal commands and two independently serialized
headers. Delay seat 0's report for 50 until advance 101. Reports for
100 from seat 0 at 100 and seat 1 at 100 must expose the reversal even
if both recordings make the same error. Moving only seat 0's report for
100 after its report for 50 restores valid order. Reverse the seat roles
as well. An end at 449 needs nine paired reports. An end at 450 requires
ten. These synthetic cases do not establish what a live writer stores
at either boundary.

Bind the [T688 measurements](../reference/fixtures/T688/README.md) to
the recorded native report output for every writer and reader. For each
game encode the rows in observed order as decimal beat, one ASCII space,
lowercase digest and CRLF, including the final CRLF. Require the SHA-256
of those bytes to match the reader's recorded report hash. Reject a
changed digest even when all readers agree with one another.
