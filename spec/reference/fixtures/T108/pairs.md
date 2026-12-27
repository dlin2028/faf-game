# T108. Check the empty reader set

The first server reached the forced stop at beat 360. The private
verifier stopped during its live summary, before any reader ran.
Keep that attempt closed. Its failure concerns counting comparisons.
It supplied no split or removal observation from a reader.

| First attempt | SHA-256 |
| --- | --- |
| Private plan | `f69900ae46e19d9222bdf44540d1713e96a60c4eb06b6d1bcfbe3b2ee98423c9` |
| Final stage receipt | `e6d01a3f3db75aa429d22743e4aab072464c0c17b9cdca670d3eb8a4e29dd7dd` |
| Native recording, 9,309 bytes | `851e08da43c63480b7a8893cdc93727189ea87ba2b19f189aa531b8589c98849` |

For zero readers, `n * (n - 1) / 2` produced negative zero.
The array length was positive zero. Strict comparison rejected
the difference. Calling the same summary on an empty array
reproduced this failure without any game data.

## New attempt

Keep the [method](method.md), original [inputs](inputs.md),
[plan](plan.json), native acceptance tests, negative controls,
predictions and release stages. Use a fresh directory and seal
all identities again, including this amendment. Use a new server
recording. Verify it independently against the original requirements.
Compare its live states, checks and report positions to the first
attempt separately. Do not fill any reader slot with prior evidence.

Specify a positive zero pair count for n below two. Retain strict
equality and the ordinary expression for n from two through ten.
Run the actual summary on all eleven prefixes of the synthetic
reader schedule before launch. Require the counts in order
0, 0, 1, 3, 6, 10, 15, 21, 28, 36 and 45. Check each ordered
identifier pair with the earlier reader on the left. Require no
responses or inferred target for zero readers. Reject a lost pair,
duplicate pair or reversed pair even if the total remains correct.
A rejected stage still stops the attempt.
