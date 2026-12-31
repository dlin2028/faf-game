# T496 · Sim-104 AI replay checks

Use the [sim-104 manifest](../../../reproduction/sim-104.md) with the same
recording identities, mounts, live windows and post-game comparisons as
[T487](../T487/README.md). Compare state and check rows, missing reports,
end beat, army outcomes and event order. Preserve separate counters for
the recording's original writer and the current readers.

| Set | Recordings | Live states | Checks | Timed results | Scope |
| --- | ---: | ---: | ---: | ---: | --- |
| [T246](../T246/sim-104.tsv) | 54 | 566,688 | 11,360 | 117 | 25 terminal, 29 EOF |
| [T288](../T288/sim-104.tsv) | 54 | 606,376 | 12,150 | 277 | 46 strict |
| [T289](../T289/sim-104.tsv) | 54 | 659,136 | 13,210 | 277 | 47 strict |

The current providers agreed on every compared state, check and timed
result. T288 uses the independent atlas. T289 uses private stock map
inputs. Neither set covers the longer T487 recordings on sim-104.

## Historical writer diagnostics

The T246 [line and verdict counts](counts.tsv) distinguish two differences
between sim-103 and sim-104. Count each `DESYNC-LINE Beat` in order and
read the mismatch number from the separate final verdict. Compare the
two complete state and check texts before interpreting either number.
For both SHA-256 columns, normalize CRLF to LF, remove trailing whitespace
and encode as UTF-8 without adding a final newline.

* A07 ends at 8,947. Both logs contain the same 178 lines through 8,950.
  The final verdict changed from 177 to 178. The six timed results match.
* A42 ends at 6,791. The later log includes one extra line at 6,800.
  Both verdicts report 134. The two timed results match.

All 54 pairs have identical state and check texts through shutdown.
The historical verdict sum changes from 11,246 to 11,247. The observations
do not establish why the log and verdict counters differ. Neither count
measures divergence between the two current providers. An EOF case
cannot establish a terminal result.
