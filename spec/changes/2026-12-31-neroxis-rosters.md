# T537 · Occupied starts on Syrtis Plateau

Extend [T531](2026-12-31-neroxis-ai.md) to three and four active
starts with the same generated field, protocol, pinned tools, match
seed 4165, speed 10, 28,000 beat limit and all 33 defaults. Use
the [T525 seven file identities](../reference/fixtures/T525/map.json).
The reference uses its own existing field and the candidate uses
only the installed sim-112 field. Preserve the older two-seat cases.

Use [matchPlan](../../tools/match.mjs) with the following ordered
players. Assign Test1 through Test4, starting spots and army IDs
consecutively from 1. Faction numbers denote UEF 1, Aeon 2,
Cybran 3 and Seraphim 4. Distinct teams 2, 3 and 4 make three
independent sides. Do not substitute random assignments.

| Case | Start 1 | Start 2 | Start 3 | Start 4 |
| --- | --- | --- | --- | --- |
| teams | 1, 2, rushcheat | 3, 3, easy | 2, 2, adaptivecheat | 4, 3, medium |
| ffa | 4, 2, rushcheat | 2, 3, easy | 3, 4, medium | closed |

The three columns within a start are faction, team and AI. Use
these byte counts and SHA-256 values to check the serialized input.

| Case | Bytes | SHA-256 |
| --- | ---: | --- |
| teams | 2215 | `c19f1ae1911cfb1a7bfb31d714286a8c0e75ce1b8ca0a090aab34300324ed3a0` |
| ffa | 1923 | `581281bab9cc037aa59f7da8d291a7906974c8879f487f257e405664fb42dc81` |

Measure the extra armies, owners, ordering and game results again.
Expect the four map start declarations, then two civilian entries
after the active roster in the native recording. Include only the
active players in the builder and winner checks. Preserve the
order and tick of every result, including a losing team with
separate commander deaths, and require a natural GameEnded.

Compare both writers and both native files on each provider.
Capture every state from beat 0, every scheduled check, report
contents and delivery, order authority, end beat, results, actual
file providers and registry order. Record the two shutdown states
separately if present. Check unchanged identities before and
after every read. Report the first unequal stage, field and beat,
including missing or extra rows. If a server hits the cap or a
process fails, preserve it as an incomplete attempt and identify
the common prefix. Do not round values or discard unequal samples.

Reject swapped teams, missing players, changed civilian ownership,
wrong timing, incomplete event coverage or a changed map identity.
Keep raw reference captures private. These are local headless
tests. Authenticated lobby matches and direct desktop recording
exchange have separate requirements.

## Report timing control

Both teams recordings at seed 4165 lack the computed beat 8800
report. Keep both immutable. Repeat the four-seat case one time
as `rematch`, changing only MatchSeed to 4166. Use the same
roster, game rules, engine and speed. The input is 2,215 bytes
with SHA-256 `dd674359944a779c77690fe2e797c694df1600cdeb246783355abb4f6305c785`.
Check both writers, every scheduled report and all four readers.
Record a second failure as observed. The second seed cannot
supply a missing record for the first.
