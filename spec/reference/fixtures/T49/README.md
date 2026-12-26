# T49 · Testing 25 ms of local command lead

[T43](../T43/README.md) found an early stop with 20 ms, an extra report with 40 ms, and both missing and extra reports with 150 ms. At speed 10 the intended beat spacing is about 10 ms at full speed. The public driver subtracts the lead from the time of the next issue and may catch up when behind. See the pinned engine's `src/moho/sim/SimDriver.cpp` at lines 1484–1512. A lead of 25 ms is between two and three nominal beats. This is a test of local server recording under changing load. The calculation gives no guarantee about the last command.

## Protocol

1. Run the original T43 setups twice each with an explicit 25 ms lead. Use sim-11 A18, A13, A16, A47 and A21, followed by sim-17 A02. Use the same order for both batches. Preserve all failed attempts, process results and timing. The earlier captures remain evidence in their own right.
2. For a separate case outside the tuning set, repeat sim-20 A14 from [T42](../T42/matches/README.md) twice at 25 ms. Its game ended one beat after a missing report. Preserve the original match, provider, recording identity, checks and known warning. Do not use a later implementation or another roster.
3. Apply all original [T43 metrics](../T43/README.md), game and reader conditions. Take the replay size and digest before playback. The timeout is external and may run up to 7,200 seconds per process. A failure of the original strict validator is still a failure even if a separate end diagnostic succeeds. Keep the default unchanged. Never substitute a new capture for an incomplete original.
4. Require the same winner and build counts, exact live state and check agreement with the earlier server and own reader, and complete reports with no excess, order, source, checksum or timing fault. Compare shutdown samples separately. If all fourteen cases pass, report this as evidence for a local test option on these cases only. If any fails, retain the particular failures and withhold a general recommendation.

No change to the retail game, lobby, map, rules, recordings, peer or production timing follows from this experiment.
