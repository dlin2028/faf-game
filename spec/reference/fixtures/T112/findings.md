# T112. Both sim-34 builds played both A16 recordings

All [six roles](roles.tsv) passed in the [specified order](method.md).
Each run ended at beat 4,123 with team 2 winning. The armies built
184 and 69 units. The four readers last observed victory at 4,093
and defeat at 4,041. Each found the first game end at 4,123 before
two shutdown states. Every process exited zero. No role was skipped.

## What agreed

The relocated production build P and independent build I shared
6,295 generated files, 191 runtime inputs and 61 scenario entries.
P supplied 14 additional desktop files. Both used the same native
engine and FAF rules. The [installation identities](recordings.tsv)
are the original sim-34 profiles in the [published specification](../../../FAF3840.md#edition-under-test).

The 2,002-byte headers match the earlier A16 recording in
[T86](../T86/fresh.tsv). Both have SHA-256
`e1efc3e9572e609c4aa207406bc397effbd327b786658168e0f9b2ccc6ccf8f6`.
Both servers and all four readers agreed on 4,124 live states and
83 computed checks, including zero. This gives 61,860 equal state
comparisons across the 15 pairs. All 12 shutdown state comparisons
across the six reader pairs were equal.

All [reader traces](readers.tsv) match the earlier state, check,
lane and Sync identities. The four readers decoded 16,504 complete
frames in total. Each saw the 5,334 ordered registrations and
61 distinct loose content files, including 38 models. A few repeated
package operations varied. The table preserves those counts.

## What differed

| Writer | File bytes | Single advances | Advances past 4,124 | Same-beat reports | Maximum delay |
| --- | ---: | ---: | ---: | ---: | ---: |
| P | 32,846 | 4,133 | 9 | 12 | 13 |
| I | 32,860 | 4,135 | 11 | 41 | 14 |

Both streams started with one source selection and closed on an
advance. All 166 stored reports carried the expected value.
[Delivery positions](reports.tsv) count preceding advances. They
differ at 71 of the 83 scheduled beats. The first difference, at
beat 50, was also each writer's maximum delay. P delivered it
after 63 advances and I after 64.

Each process logged one profile directory warning, a known preferences
fault with its traceback and six other warnings. The table includes
the profile warning in `other_warnings`. The two servers also
had the empty preferences messages described in [T102](../T102/findings.md).
T86 retains counts for this comparison. Its original warning order
is unavailable here.

## Independent check

A second parser reopened both recordings to EOF, the six state and
check traces, all four reader dumps and all 124 file receipts. It
verified the six seals and 18 tool identities. It rejected 50
in-memory variations, including a delay of 128, and accepted a delay
of 127 on both streams. The independent installation comparison
used manifest entries and recorded receipts. The launch procedure
checked the installed files themselves.

The [public tests](exchange.test.mjs) check the tables and delivery
rules against the earlier controls. They cannot rerun private files.
This establishes local recording exchange on one authored field.
It leaves original-client playback, live service admission and other
maps open.
