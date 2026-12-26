# T33 · Twice the live limit

**Outer Beacon reached the configured stop at beat 28,000.** Keep both the initial timeout and the longer wall-clock repeat as [incomplete attempts](timeouts.md). The first jobs retain their own results even if the same input reaches victory later.

For a complete server run stopped by the beat limit without a winner, use a new server and reader in separate directories. In the live command increase the stated limit to 56,000. Allow two hours per process outside the simulation. The new limit affects the launcher request only. Require exactly the same match bytes, field, roster, seed, check schedule, paths relative to the new directories, build identity, speed and command policy. Do not load a save or supply commands. Compare all the complete published states and checks against **both** earlier attempts, including beat 28,000 when published. Keep any incomplete final line separate. Do not expect two different cutoffs to emit the same last commands.

Reopen the new recording with the same native reader, without a reader beat cap, when the producer has closed it normally. Inspect the strict verdict from the new session using its actual 56,000-beat request. Count at most one terminal game for each position in the field catalog. If no result is reached by that limit, retain the nonterminal classification. Report any differences and warnings in either direction apart from the question of game end.

If a previous reader timed out after its server finished, compare every available complete reader prefix as well as the server prefix. Distinguish reader shutdown rows from live game coverage. Compare the new reader separately with its own server. In all cases keep a failed, short or absent recording out of the pass count.
