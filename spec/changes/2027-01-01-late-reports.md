# T634 · Late reports on completed Neroxis games

Repeat [Teams](../reference/fixtures/T537/README.md) on Syrtis Plateau
and [Six](../reference/fixtures/T539/README.md) on Syrtis Six. Keep
the two original seeds, normal scheduling, unmodified game settings,
all AI plans, seat order, map inputs and the pinned engine. Do not
substitute the rematch or Sixseed. Use a fresh profile and retain
each new recording without editing it. Record the executable,
manifest, map, roster and stream identities. Keep a failed check
in the result even if both writers fail it.

## Measurement

For each recording count ordinary advances. Read one row per scheduled
beat from the writer's computed checks, including zero, through the
last live beat. Match each stored report by beat, authority and digest.
Retain byte offsets, the number of advances before each report and
the number of subsequent advances. Reject a duplicate, an unexpected
beat or authority, an altered digest, a skipped interior report or
preceding advances that move backwards. For a trailing omission,
record the last stored report, first absent beat and remaining advances.
Never supply a missing value from a computed check. Compare state,
check and timed army outcomes to the screened earlier game before
attributing any report difference to the writer.

Teams ends at beat 8,807. Six ends at beat 11,255. Their original
recordings omit 8,800 and 11,250 respectively. Compare the available
advances with the observed placement of preceding reports. Use
[Nine](../reference/fixtures/T615/README.md) and
[Default](../reference/fixtures/T531/README.md) as short end-interval
controls. Treat a correlation between delivery delay and omission
as a timing observation. Require the measured producer and consumer
order to conclude that a specific report was still pending when
the writer closed. Do not change the engine or relax the replay gate.

## Test

Run the parser on the original paired receipts and each fresh
recording. Exercise a late complete report, a missing final report,
a missing interior report and a wrong digest. Keep the live endpoint
separate from extra advances and checks during shutdown. Report
computed agreement and actual recording completeness separately.
These controlled AI games cannot qualify either service role.
