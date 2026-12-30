# T487 · Sim-103 campaign results

Replay the existing privately held campaigns using the
[sim-103 installation](../../../reproduction/sim-103.md) with no
diagnostic layer. Use the [T246](../T246/method.md),
[T288](../T288/method.md) and [T289](../T289/method.md) recording
and comparison procedures. Keep the independently authored atlas and
private stock inputs separate.

| Set | Runs | Live states | Checks | Timed results | Limits |
| --- | ---: | ---: | ---: | ---: | --- |
| [T246](../T246/sim-103.tsv) | 54 | 566,688 | 11,360 | 117 | 25 terminal, 29 end at EOF |
| [T288](../T288/sim-103.tsv) | 54 | 606,376 | 12,150 | 277 | 46 strict |
| [T289](../T289/sim-103.tsv) | 54 | 659,136 | 13,210 | 277 | 47 strict |
| [Long stock](long-103.tsv) | 54 | 1,115,268 | 22,332 | 277 | 42 strict |

Every compared state and computed check agreed. T246 compares the
current providers on historical recordings. Counts against the old
writer still contain 11,246 mismatches, the same per recording on
both providers. The 29 EOF cases cannot establish terminal outcomes.

## Longer stock runs

Match each recording to its phase's sim-98 row by recording digest,
field and case. Compare all scheduled computations, stored reports,
terminal beats and ordered results. The two T411 prefixes end at
28,000. The distinct T414 recordings finish S39 and S51 and count
once each in the totals. The phase and case together identify a row.

| Case | First unequal sim-98 state | First unequal sim-98 check | Sim-103 end | Results matched |
| --- | ---: | ---: | ---: | ---: |
| S24 | 15,022 | 15,150 | 19,419 | 6 |
| S28 | 23,958 | 8,150 | 31,283 | 8 |
| S52 | 15,039 | 15,050 | 34,459 | 8 |

Sim-103 retained the other 51 completions and resolved the three
live differences. In the completed runs, 22,322 stored reports
agreed with the corresponding computed checks. Ten recordings lack
one report and two contain an extra one. All 54 ended at the same
beat as their references. The warning and script fault counts also
matched. Both providers still logged 3,666 script faults.

The timed match digest covers each corresponding result in order.
Join the case, zero-based index, beat, army and result with tabs,
then write LF after each row. Use SHA-256 of these UTF-8 bytes
without a header. The digest for zero events covers zero bytes.
Run `node --test tests/long-campaign.test.mjs` to check the joins
against the prior references. The private map inputs and historical
recordings are outside the standalone package.
