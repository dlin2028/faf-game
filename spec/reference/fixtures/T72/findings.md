# The footprint-based spacing did not improve reference agreement

Keep the current group models. Neither [candidate](../T70/experiment.md) recovered an exact public sequence on a previously different case. The new O model also increased the final-credit error on the first heading.

All 20 [historical recordings](../T28/pins.tsv) ran through the paired [T72 procedure](README.md). The earlier generated group and children are the `both` arm of T28. The candidate changes only the parent model in that arm. Both editions used the same synthetic decisions and the same generated child models. These cases are distinct from T70's fresh independent headings and distances.

## Last credit after the order at tick 120

The last two columns count differing ticks across the complete published sample for each [earlier](../T28/comparison.tsv) and [candidate](comparison.tsv) comparison with the reference.

| Case | Reference tick | Earlier tick | Candidate tick | Earlier differences | Candidate differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| D first heading | 138 | 138 | 138 | 0 | 0 |
| D second heading | 137 | 138 | 138 | 10 | 10 |
| O first heading | 212 | 147 | 146 | 69 | 82 |
| O second heading | 150 | 147 | 147 | 12 | 12 |
| D reserved | 251 | 247 | 249 | 8 | 5 |
| O reserved | 267 | 256 | 258 | 29 | 40 |

Both reserved cases gained two ticks toward the reference final credit. In the O case, the first different public sample moved from 237 to 227. The number of different samples increased by eleven. The [activity ledger](activity.tsv) retains the first movement and reclaim flags, first payment, exhaustion and ending balances. All 20 cases retained their order counts, requested counts, remaining count, final credit totals and stores. The reference's first O heading involved movement during work. Neither generated model reproduced it.

## Simulation and recording

Each of 20 [ordinary readers](readers.tsv) agreed with its observed twin. Across the 6,620 state samples and 148 checks, the candidate differed from the reference in 534 states and 24 checks. Ten readers exited 1 with a total of 24 mismatch reports. These failures remain in the results. Seven cases matched every internal comparison. Fifteen matched the measured public sequence. The candidate changed 301 states and 17 checks from the earlier generated arm. Changes in public samples relative to that arm occurred in only three cases, totaling 51 ticks.

The reader rows include the verified model access sequence in T28 product order. G means a generated file read, and a dash marks an unused file. The reference comparison uses the [T28 columns](../T28/method.md). The final five reader fields instead compare with the prior generated arm. The first changed public sample uses the script clock. Run `node --test spec/reference/fixtures/T72/*.test.mjs` to check both baselines, the exact inputs and the adoption decision. No stock coordinates or child arrangements enter the evidence.
