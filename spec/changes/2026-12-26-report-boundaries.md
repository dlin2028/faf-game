# Verify the loaded observer and command boundaries

Applies to the finite unit-advance trial profile, the terminal boundary diagnostic and the structured summaries of those trials. Preserve the [original report method](../reference/fixtures/T33/reporting.md) and the independent [native replay observations](../reference/fixtures/T51/README.md).

## Observer identity

For every playback require one actual load line before any result, for example `[headless] loaded in 3.4s: 2 armies, focus -1`. Require the exact army count in the run request, the ordinary unfocused reader, a nonnegative decimal seconds field, and no other such line. The requested settings alone cannot establish what the reader loaded. For E at natural game end the remaining lines are the game end at E, a summary through E+2 and a successful verdict. For a bounded stop keep [the distinct load and exit rule](../reference/fixtures/T33/stops.md). A second end, duplicate load, wrong order, army count, focus or exit must fail.

## Report positions

For the initial report require zero prior advances. For a positive scheduled beat B and a report after N unit advances but before the next one, require 0 ≤ N − B ≤ 127. This tightens the former cutoff by one and leaves exact digest equality mandatory. The following line numbers refer to the pinned engine under `src/moho`.

* `sim/SimDriver.cpp` lines 774, 1051–1072 and 1319–1332 start dispatch at beat one after publishing the initial sync. `sim/SimTick.cpp` lines 465 and 924–947 publish a beat and advance the counter.
* `net/CClientManagerImpl.cpp` lines 1449–1488 dispatch the pending commands before the next unit advance. At that instant the counter is N+1.
* `sim/SimChecksum.inl` lines 173–206 retain beats from counter minus 128 through counter minus one. A reported lag of 128 advances is outside this interval. Exact agreement with the computed value remains necessary even for an early report that the native application skips.

Only admit an Advance-EOF summary with the last report strictly before the last advance. A boundary observation with N equal to E requires a positive E away from the 50-beat schedule, all scheduled reports complete and the strict test still failed. A 25 ms control at the original sim-20 baseline has the original size and digest receipt. Retain the shorter digest-only provenance for the earlier T43 controls.

## History with an earlier cutoff

The historical second attempts for [A29 and A30](../reference/fixtures/T46/README.md) have the same sim-11 manifest as the other T33 trials. For their historical report rows use the corresponding T46 trial and unfocused reader identities. The A30 end is 24,483. The A29 `old_end` column is the last live beat at the 28,000 limit and the native end is absent. That baseline has 28,001 server states and 28,004 reader states. If the comparison finds an unequal common sample at 28,000, the missing warning must have `absent` in the prior advances column because the report never existed. No numeric position may be inferred. All other missing warnings for an observed unequal check require the measured report position. Keep early exit counts distinct from common-interval mismatches.

In an extended fresh A29 run use its declared 56,000 or 112,000 limit. No other field inherits a longer limit from A29. Count a terminal result only below the respective limit. Keep a stopped run separate and report it even when another run on the same field later ends.
