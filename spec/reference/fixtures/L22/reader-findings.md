# L22 implementation checks before private playback

The historical producer string and v1.9 framing are different identifiers. At the pinned public revision, `src/moho/misc/ReplaySessionSetup.cpp` lines 410–445 use the FAF release parser before reading the v1.9 banner at lines 484–495. The standard reader can reject the former before seeing the latter. Changing only the mounts did not alter the [standard control](stock-result.md). The separate [native experiment](reader-integration.md) retains that rejection and asks a narrower question about a single authenticated recording.

## Build and denials

The first build stopped on an ambiguous compilation database match. Restricting selection to the intended headless and engine targets resolved it. Four units compiled and the private link completed. The [screened build receipt](reader-build.json) records the executable identity used for these checks.

The [19 synthetic invocations](reader-negative.json) all returned 64 with the expected rejection stage, empty stdout and unchanged working-directory file inventories and contents. They used no engine data, no real recording and no real recipe.

| Stage | Cases | What the evidence covers |
| --- | ---: | --- |
| Arguments | 9 | Missing or extra arguments, different mode, focus, timeout or ordering, and three path substitutions. |
| Output | 2 | Existing preferences or state file. Neither was overwritten. |
| Recording | 8 | Missing, empty, short, long, zero-filled, foreign-family prefix, correct prefix with invalid body and malformed bytes. The last four have the expected size. |

The JavaScript pin check separately rejected a synthetic initialization file. Recording authentication necessarily precedes native recipe authentication. A wrong recording cannot test the native recipe or post-authentication parser. This phase therefore makes no claim of a native acceptance, successful data load, command execution or simulation. The [seven independent tests](reader.test.mjs) cover screened metadata, a changed source count or authority, the two ordinary refusals, clock boundaries, absent and different startup values, missing, additional and reordered observations, source-file identity and denial counts. Their synthetic numeric values are local test inputs only.

## Why the first check needs an independent comparison

Every path below is relative to `src/` at the pinned public revision.

1. `moho/sim/SimDriver.cpp` lines 774, 1329–1332 and 1056–1071 set the initial dispatch target to one, publish the opening sync, and then update clients before each subsequent publication. `moho/sim/SimTick.cpp` lines 924–945 finalize each stored hash and advance the simulation counter.
2. `moho/net/CReplayClient.cpp` lines 66–75 and 177–222 start with source 255 and queue authorized messages through each advance. `moho/net/CClientBase.cpp` lines 538–539, 582–587 and 681–687 remember whether dispatch started without a source. A VerifyChecksum in that initial segment is skipped while the dispatched beat is zero. The first source selection alone does not clear that initial condition.
3. `moho/sim/SimChecksum.inl` lines 173–207 require a valid source and a referenced beat in the half-open interval `[current - 128, current)`. L08 compares that interval to the number of preceding advances A. All twelve checks have B=A, which puts all twelve outside that arithmetic window. At a simulation counter of A+1 the same twelve fall inside. The initial dispatch rule can still remove the first from native comparison. These counts are predictions from source, separate from a trial.
4. `headless/ReplayRunner.cpp` lines 1325–1349 export nonzero computed checks and published states. `scfa/core/algorithms/MD5.cpp` lines 43–56 render the stored bytes in memory order. `reader-check.mjs` compares bytes 3–18 within each 23-byte check record to the native text for the same beat. It checks the signed little-endian beat at byte 19. It never shifts a check or guesses a missing value.

The move and self-destruct records follow 255 and 294 advances respectively. In this driver their candidate dispatch targets are 256 and 295. Neither a frame offset nor a dispatch target proves that a particular game rule handled a request. Record any actual command evidence independently. The file has no explicit EndGame and no stored check after beat 550. Never infer the winner, normal completion or final state equivalence from those checks.
