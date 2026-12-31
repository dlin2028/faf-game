# T601 · Atlas AI controls through sim-120

Repeat [T520](../T520/README.md) on the installed editions below.
The cases use Atlas, so they do not contribute to Neroxis
acceptance. T246 checks an older interrupted or completed recording
against the paired reader. T288 includes the timed results of all
54 recordings. Use [T496](../T496/README.md) for identities and
[T487](../T487/README.md) for the comparison procedure.

| Set | Editions measured | Live states per edition | Checks | Timed results | Limit |
| --- | --- | ---: | ---: | ---: | --- |
| [T246](../T246/sim-120.tsv) | 109, 112–120 | 566,688 | 11,360 | 117 | 25 terminal, 29 EOF |
| [T288](../T288/sim-120.tsv) | 109, 111–120 | 606,376 | 12,150 | 277 | 46 strict |

T246 also compares normalized state and check digests through
shutdown with [the original receipts](../T496/counts.tsv).
Normalize CRLF to LF and strip final whitespace from each stream.
Every pair agrees. The T288 tables agree with sim-104 in all
columns. Eight original recordings still miss the strict criterion.
Do not infer a winner from an interrupted game or count an absent
edition as a pass. No new stock-map runs are required.

## Historical counters

Keep [the writer comparison](historical.tsv) separate. Take each
log line from its first `DESYNC-LINE Beat` marker through end of
line. Hash the ordered suffixes joined with LF without a trailing
line break. Count the lines, retain the last reported beat and
also record the independent historical verdict from the comparison.
The last two columns list rows that changed relative to sim-104.

| Edition | Lines | Verdict | Different suffix stream | Different verdict |
| --- | ---: | ---: | --- | --- |
| 104 | 11,249 | 11,247 | none | none |
| 109 | 11,248 | 11,247 | A32 | none |
| 112 | 11,248 | 11,247 | A07 | A07, A42 |
| 113 | 11,248 | 11,246 | A07 | A07 |
| 114 | 11,249 | 11,248 | none | A42 |
| 115 | 11,248 | 11,246 | A07 | A07 |
| 116 | 11,248 | 11,247 | A07 | A07, A42 |
| 117 | 11,247 | 11,246 | A07, A32 | A07 |
| 118 | 11,248 | 11,247 | A07 | A07, A32 |
| 119 | 11,248 | 11,246 | A07 | A07 |
| 120 | 11,248 | 11,246 | A07 | A07 |

The counts can change independently. For example, sim-114 has
identical suffixes and one different A42 verdict. These comparisons
do not isolate the cause. The first sim-117 A51 attempt exhausted
storage. Only the fresh complete retry is included.

Run `node --test tests/campaign-109-120.test.mjs` to check
the measurements against sim-104 and the earlier coverage limits.
