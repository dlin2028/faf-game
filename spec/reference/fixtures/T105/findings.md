# T105 · The check changed sides

At the same scheduled check, switching the removal from number
12 to number 6 reversed which substitution caused a mismatch.
In both recordings the changed set contained the erased ID.
A fixed effect of the remaining models fails this test.

| Order | Move | Work | Removal at 300 | ID belongs to | First model | Other two models |
| --- | ---: | ---: | ---: | --- | --- | --- |
| [180](../T103/arms.tsv) | 181 | 265 | 12 | Remaining ten | All equal | Only 300 differs |
| [198](arms.tsv) | 199 | 283 | 6 | First four | Only 300 differs | All equal |

The [new recording](method.md) has SHA-256
`27aa4d6dd059859da3371181ecfbf8fc69b2803a69f5707858f77319a5ab0471`.
It stopped at 360 by request and contains 372 advances.
[Check 300](reports.tsv) was recorded after 303 advances. Both
credits rose at 301. The [event schedule](events.tsv) shifted
by 18 from T103 throughout. Neither payment nor the stored report
position gives the erasure tick.

## What was known before opening the result

1. The full child substitution changed only check 300 in clean
   and observed play. The independent reviewer confirmed 14
   distinct lifetimes, the six readers and all 15 initial pairs.
2. With the first clean reader's checks, notices and exit hidden,
   the reviewer rebuilt the four changed IDs from its updates at 113
   and the ten others by subtraction. The reference erasure at
   300 belonged to the first set. Only then was the result opened.
3. Both readers in each subset reproduced the predicted membership
   directly. All eight checks on the first subset matched the full
   child case byte for byte. Both readers of the remaining subset
   matched the reference throughout the check stream.

The [ten readers](roles.tsv) supplied 3,750 states and 80 checks.
Only state and view 113 changed from the controls in the substituted
arms. The [45 comparisons](pairs.tsv) include the shared tails and
account separately for 39 unilateral packets with 78 entries.
Each observed arm supplied 351 samples. Every process retained the
seven known warnings including the preferences fault. Four readers
also reported a single checksum mismatch and exited 1.

The independent review rejected 32 corruptions including a
count-preserving exchange of erasure IDs between the two subsets.
The [portable tests](findings.test.mjs) check the reversal, schedule,
pair counts and boundaries. Raw identities remain private.

This result predicts which **substitution** matters for these two
removals. It does not explain which value enters a check, guarantee
the rule for another group or supply an independent substitute.
The experiment used authorized read-only inputs on an authored
field. No original-map, standalone or peer case passes on this basis.
