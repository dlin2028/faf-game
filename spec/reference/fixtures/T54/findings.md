# Wider spacing changed reclaim timing and worsened the six-case comparison

Keep the current generated parent models. The private alternative increased public differences against the [historical T28 series](../T28/observations.tsv) from 128 to 136 script ticks across six delayed trials. It shortened the first oak case by another tick. Two reserved cases moved closer to the historical payment times. Both findings matter because the proposal had to improve the series without losing a case.

## What changed

Both generated parent families passed the [scale condition](README.md). The baseline generator reproduced both installed model digests before substitution. Only the two independently authored parents differed in the private overlay. The test used fresh recordings for each provider. The live games never mounted reference material.

| Trial | Last credit on baseline | Last credit with wider spacing | Historical last credit | Differing public ticks on baseline | Differing public ticks with wider spacing |
| --- | ---: | ---: | ---: | ---: | ---: |
| D first | 138 | 138 | 138 | 0 | 0 |
| D second | 138 | 138 | 137 | 10 | 10 |
| O first | 147 | 146 | 212 | 69 | 82 |
| O second | 147 | 147 | 150 | 12 | 12 |
| D reserved | 247 | 249 | 251 | 8 | 7 |
| O reserved | 256 | 262 | 267 | 29 | 25 |

The six baseline public series matched T28's generated group arm at every sampled tick. The same terrain, save, match, scenario and clean script hashes identify these scenes. The historical provider differed. The paired generated games establish what the proposed change did on sim-26. The historical comparison measures similarity on this selected set only.

## Which delay changed

All 33 baseline intervals between payments lasted three script ticks. Seven intervals on the alternative lasted longer without a Moving sample. Two occurred in D reserved and five in O reserved. Both reserved trials had 111 Moving ticks on each arm. Their first payments stayed at tick 235. The first oak payment moved from 126 to 125. Neither generated first oak trial reproduced T28's historical movement.

The commander callbacks locate the difference. Sum elapsed ticks from `OnStartReclaim` to the commander's `GetReclaimCosts` call across each queue. That sum rose from 5 to 7 for D reserved and from 8 to 14 for O reserved. It fell from 10 to 9 for the first oak case. The quoted duration and the total interval from quote to `OnStopReclaim` stayed fixed within each pair. Each shift before the quote equals the shift in final payment. The native prop task can wait for aim in this interval. These public callbacks do not identify the precise reason for the wait. See `scfa-re/src/moho/unit/tasks/CUnitReclaimTask.cpp`, lines 457 to 461, 525 to 549 and 695 to 710.

All six native pairs first changed at publication beat 100 in a prop update. Three had identical measured play despite different native state and scheduled checks. Read the [paired comparisons](comparison.tsv) separately from the [provider receipts and sampled changes](results.json).

## What happens without a reclaim order

In both quiet splits only beat 100 changed. Each pair had one differing state, one differing scheduled check and one differing view. The D pair had five differing prop updates and the O pair had eight. No commander received a reclaim order. All public observations agreed. These tests show that the native split difference can occur independently of the payment delay. Both intact groups, both standalone children and the absent control matched across providers on every measured output. The standalone and absent cases did not load a changed parent.

## Coverage

Both fresh cases preserved measured play, including payment ticks. Their first native differences again occurred at beat 100. Neither has a historical counterpart.

All 30 local server trials reached the requested stop at beat 360. Clean readers reproduced all 10,830 live states and 240 scheduled checks. The recordings contained all 240 reports. The 30 observer readings matched their clean readers through that interval, including 10,830 view packets and 42,516 entries. The observers sampled 10,530 public ticks and paired all 112 requests with one start, quote and stop each.

Each process emitted one warning about the unavailable application data directory and five preference warnings in its isolated profile. The seventh warning reported the empty field's zero prop count before the script created its subject. No other warning category appeared.

## Limits of this local trial

T28 gives both scripted idle seats the local server as controller. The project replay parser flagged both synthetic zero owner IDs as unsupported in every recording. Its diagnostic report reader preserved these findings. The native headless reader ran the same unmodified local recording with its normal checks. This procedure does not qualify a recording for transfer, establish independent human ownership or test an online session.

The stop is deliberate. No result establishes a match through natural victory, mixed-client compatibility or exact stock openings. The public comparison supplies no basis for fitting positions or applying a fixed delay.
