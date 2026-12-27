# T127. Two seat changes predict the fault on Ferryman Steps

**Seat 6 was neither necessary nor sufficient.** With the E factions and seed,
mask 2 changed only seat 2 and produced one `GetBuildLocation` fault.
Mask 32 changed only seat 6 and produced none. Every server and reader
agreed on the ordered AI choices, warnings and fault counts in its pair.

The [planned test](method.md) used six AI seats, all 33 [typed defaults](../T01/settings.json)
and a live cap of 233 on sim-34 with FAF 3840. The E control matched
the [T111 A25 setup](../T111/fresh.tsv) and the D control matched
[T126 d233](../T126/findings.md). Both reproduced the first 234 live states
and five checks of the corresponding historical server. E had no target fault.
D reproduced its six selected archetypes, four build warnings and two
target faults on both roles.

## All four A25 blocks gave the same classification

Each block covered all 64 masks. Both seeds and both faction assignments
gave the following counts per role.

| Requested replacements | Masks per block | Faults per case | Build warnings per case |
| --- | ---: | ---: | ---: |
| Neither seat 2 nor seat 5 | 16 | 0 | 0 |
| Only seat 2 of those two | 16 | 1 | 2 |
| Only seat 5 of those two | 16 | 1 | 2 |
| Both | 16 | 2 | 4 |

The inclusion-minimal positive masks were **2 and 16** in EE, DD, DE
and ED. Seat 2 requested `adaptivecheat` and seat 5 requested `techcheat`
in place of `easy`. Either change was sufficient. No seat was necessary.
This count rule came from the observations. It identifies no offending army.

The seat-6 prediction got 128 of 256 cases right, with 32 false positives
and 96 false negatives. Of 768 single-seat changes directed from E to D,
128 gained a fault where there had been none. Each block had 16 such
gains at seat 2 and 16 at seat 5. No edge lost fault presence. Of the
640 unchanged edges, 128 increased the count from one fault to two.
All 128 seat-6 edges preserved the count.

The ordered archetypes changed on 756 single-seat edges, with 1,372
changed positions. Changing only factions preserved all 128 selections
of six archetypes. Changing only the seed altered 112 of 128 selections.
Neither comparison changed the target or build warning count.

## The nine positive masks did not transfer

The [held fields](../../../atlas/catalog.tsv) each used the same 14 DD
requests. Nine were positive on A25. Both held fields lost all nine
positives and kept the five negatives. Scores below apply separately
to the server and the reader.

| Field | Positive cases | Build warnings | Seat-6 rule correct | A25 DD prediction correct |
| --- | ---: | ---: | ---: | ---: |
| A07 Garnet Steps | 0 of 14 | 0 | 7 of 14 | 5 of 14 |
| A48 Sea of Reed | 0 of 14 | 7 | 7 of 14 | 5 of 14 |

Each A48 case with the D personality at seat 5 logged one build warning.
None logged the arithmetic fault. The no-transfer prediction held on
all 18 positive comparisons. A07 is dry and A48 has water. Other field
differences prevent attributing the result to water. These trials do
not establish that A25 is required, time a fault, predict untested rosters
or establish a game outcome.

## Live comparisons and shutdown

All 284 servers stopped at beat 233 without a result. All 284 readers
exited successfully without a mismatch or desync. The pairs matched on
66,456 live states and 1,420 computed checks. Each recording selected
source 0 once and carried five matching reports. The startup reports
preceded every advance. Of 1,136 later reports, 138 arrived at their
beat and the rest one to 14 advances later. There were 69,326 unit
advances. Readers published 3,722 additional states and no additional
check. These states belong to shutdown.

Across different requests, all 1,052 comparisons differed at checks
50, 100, 150 and 200 and agreed at zero. Every single-seat change differed
at states 1 through 233. Field and faction comparisons differed at all
234 states. Seed comparisons agreed at states 1 through 30 and differed
at zero and 233. The only other agreement was state 38 in 92 of 128 pairs.

Each role logged 256 arithmetic faults at `aiutilities.lua` line 3526
with the `GetBuildLocation` frame and its platoon caller, plus 519
ACU build warnings. Each process also had one known `GetPreference`
fault and six routine warnings. No other fault occurred. The review
checked both launches, mounts, recording authority and actual reader
operations. Each reader matched all 5,334 registrations and read the
selected field and four assigned commander models.

## Recompute the comparisons

Run `node --test spec/reference/fixtures/T127/evidence.test.mjs` from
the project root. The [test](evidence.test.mjs) uses Node and T01.
The [case table](cases.tsv) gives one row per pair in launch order.
The six letters of `request` select the E or D personality at seats
1 through 6. The first block letter selects factions, the second the seed.
`archetypes` gives the observed choices in seat order. `warnings` counts
all warning lines including faults on **one** role. `prior` lists advances
before reports for beats 0, 50, 100, 150 and 200. `tail` counts extra
reader states. `seed38` compares an E seed with its D seed counterpart.
A dash means the comparison does not start at that row.

In the [effects table](effects.tsv), `gain`, `loss` and `same` count
pairs by fault presence. The next three columns count pairs with a
different fault count, build warning count or ordered archetype list.
`ai_by_seat` counts changes at each position. `states` and `checks`
sum differing samples. The first and last differing beats apply to
every pair in the row.

The offline review verified all four stage receipts and rejected 40
altered inputs. The public test reconstructs the ordered match hashes,
scores and comparisons and checks the recorded table identities.
It uses the reported state and check agreement patterns. Rechecking
raw histories, logs, providers and recording bytes requires private
captures.

| SHA-256 identity | Digest |
| --- | --- |
| Sealed plan | `f3e3d20aad85552f10e45de577565675c89103dd431489a0c77f3544542717e5` |
| Complete review summary | `20468bf9d5576a988ad80ac04e505f3fb454ffb0cd199ce849f63c264ee1b459` |
