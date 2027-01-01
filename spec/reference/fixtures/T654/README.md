# T654 · Synchronous event logging

Follow the [logging procedure](../../../changes/2027-01-01-synchronous-log.md)
using the eight T641 industry recordings in batch `r126-152` on
sim-126. This run keeps the original engine and recording identities.
After removing the logging switch the launch descriptions match in
full, including argument order, mounts and environment.

The two [interrupted captures](cuts.tsv) are separate failures. In
one run the shield observation ends at tick 2,660. In the other the
air observation ends at tick 2,700. Each stops inside a number. For
the exact prefix compare the emitted event file without its final
LF, which the collector adds even to an incomplete row. Compare with
the start of the new event file. Keep the original logs and outputs
private. The failing streams do not count as complete tests.

With synchronous logging [all eight trials](trials.tsv) end at the
declared tick and match 22,108 states and views, 450 checks, 446,044
ordered entries and 499,188 markers. The state, check, view and
entry hashes cover all rows through the scripted cap, normalized
to LF without a final newline. The event hash covers the full file.
The live rows and outcome fields of both earlier attempts agree
with the new runs. The scenarios have no resolved army outcome.
These results support a logging explanation. They do not directly
observe the earlier writer threads or establish that synchronous
logging prevents every such failure.
