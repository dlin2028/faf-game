# T118. Frozen start identities

The [schedule](method.md) and [group pins](groups.tsv) specify the
15,749 matches in this test. Two separate encoders produced the same
full list of setup digests. The second used a literal formatter for
the match tables. All 15,749 match hashes are distinct. The first
and last labels use the following match identities.

| Case | SHA-256 of match bytes |
| --- | --- |
| `start-A01-8-00` | `55650976c843f35767629c34d196fa4907f67e6ee1e09bb801177508ca1d8f44` |
| `start-A54-1-47` | `afaec8f462cc95d3712c86f9a361c723d0e6983e490daed1234704f7e7d78bcd` |

Each group hash uses the [same plan encoding](method.md#freeze-and-run)
as the full hash. Filter the full list in place for the group, preserving
the order. To combine groups, restore block order before checking the
full hash. Never count the eight pilot cases or their 44 seats as
part of the population.

## Expected ordinary header checks

The [matrix rules](../T66/header.md) apply only to the controlled test.
Count cases with each combination before comparing actual parser
results. Solo matches use both defaults.

| Cheats enabled | Instant assist | Multiplayer | Solo | Pilot |
| --- | --- | ---: | ---: | ---: |
| No | No | 3,388 | 2,592 | 2 |
| No | Yes | 3,302 | 0 | 3 |
| Yes | No | 3,302 | 0 | 2 |
| Yes | Yes | 3,165 | 0 | 1 |

We expect 9,769 recordings to trigger an ordinary header rejection.
The matrix compares every typed field, the flag byte, fix list and
diagnostic set. No case permits a cheat command. The [plan tests](../../../../tests/starts.test.mjs)
check coverage and label selection without launching the game.
Use `node tools/starts.mjs --plan` for the projected totals.
None of these counts credits a native run.
