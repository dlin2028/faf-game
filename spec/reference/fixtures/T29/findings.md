# Tree models account for the 35 changed starts in sim-9

The [first experiment](only.tsv) kept the private reference game and
replaced only the selected tree models. Every state matched the complete
sim-9 run over all 54 openings. There were 486 differences from the
original among 4,104 live samples. In each affected army 1 view the
first changed entries were prop updates. The 35 starts had 107,033
changed entries altogether. Both scheduled checks matched on all 54
starts, including those with changes.

The [converse](except.tsv) kept the sim-9 provider except for these
models. It matched all 4,104 reference states, all 108 scheduled checks
and all 4,104 army 1 packets. No ordered entry changed. Its comparison
with complete sim-9 recovered exactly the same first changed beat and
number of changes as the first experiment.

| Scope | Result |
| --- | ---: |
| Starts with one or more selected model reads | 42 |
| Of those, starts with some state difference | 35 |
| Of those, starts with complete agreement despite the substitution | 7 |
| Empty mount controls | 12 |
| Parent model paths across starts | 267 |
| Child model paths across starts | 380 |

Counts of paths deduplicate within each start. A model used on three
different starts contributes three. The parent and child sets are
defined by T02 data operations and T08 child IDs. A separately loaded
tree that was outside the selected set retained the ordinary provider.
The converse used a private staging tree with the selected paths absent
and the single reference environment archive behind the generated
assets. Each trace showed exactly the selected paths as data operations
from that archive. No model was opened by the assessor or exported.

The reader ran unmodified, focus −1, recording the view of army 1.
The parser checked all 5,334 registry positions, exact recording digest
and stock map read, every report, beat numbering, packet counts, sorted
entry identities and their hashes. The comparison ends at beat 75.
A dash marks agreement or the absence of a differing lane.
`first_vs_full` and the last two columns compare the experiment with
complete sim-9. The other comparison columns refer to the original.

This result concerns a fixed ruleset, two AI opponents and the short
recordings only. It does not show that loading those models would
resolve the full games. [T28](../T28/findings.md) demonstrates a
difference in reclaim behavior. The measurements supply neither a
recipe for an exact replacement nor rights to ship the reference
inputs. The private mounts are absent from the playable provider.
