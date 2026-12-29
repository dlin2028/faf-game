# T358 | Reference results

All five AI games ended naturally. The original-input readers agreed
with 58,892 live states, all 1,179 scheduled checks and all 16 army
results. The recordings carried 1,179 matching live reports and one
additional post-game report. No lane desync or selector warnings were
recorded. No installed-provider claim is made here.

| Case | Natural end | Units built | Naval builds | Live checks | Strict stream |
| --- | ---: | ---: | ---: | ---: | --- |
| S41 | 11483 | 536 | 0 | 230 | Pass |
| S16 | 14143 | 908 | 0 | 283 | Extra report at 14150 |
| S32 | 6787 | 606 | 20 | 136 | Pass |
| S07 | 9183 | 1387 | 0 | 184 | Pass |
| S19 | 17291 | 877 | 13 | 346 | Pass |

S16 has 14,158 advances and its only unmatched report arrives beyond the
live end. Its reader tail ends at 14,145. Do not count 14,150 as a
scheduled live checksum or infer a differing digest at that beat.

The two water games S32 and S19 together accounted for 33 naval builds.
S16 also had water enabled but recorded no naval builds. The V2.2 offsets
are listed per army. S41 leaves no-rush off. The other four games use
one to three minutes and have offset entries for all 14 active armies.
This batch does not isolate an individual offset's effect.

All diagnostic counts remain available separately. S19 had 36 script
fault lines on each side. Its reader had 19 discarded-object cases,
one location lookup and 16 other nil-reference faults. The server had
one additional general warning. These native diagnostics did not
produce a differing live state or missing result in the reference runs.
