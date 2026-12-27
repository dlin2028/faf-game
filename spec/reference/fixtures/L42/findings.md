# L42. The score differences were present at the desktop

All 12 retained controller messages carried exactly the same
statistics text as the corresponding desktop sends. The 84
fractional values in those messages differed from the replay
statistics. A change in transit alone cannot explain that result.
These were decoded controller events. No wire bytes were measured.

In two solo skirmishes one field distinguished the
[two predictions](method.md). Formatting to 14 significant digits
and inserting a zero after the decimal point (Text) matched the
sent digits. Dividing the fractional part by ten and formatting
to 15 digits (Fraction) missed both times. This is a repeated
counterexample with one binary32 input and one full field path.
Both values were below one. Neither distinguishing send has a
controller observation.

| Group | Reads | Files | Statistics texts | Changed fractions | Text | Fraction | Plain |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| L40 and L41 | 4 | 1 | 1 | 72 | 72 | 72 | 0 |
| L35 | 2 | 2 | 2 | 20 | 20 | 18 | 0 |
| L34, L36 and L37 | 12 | 12 | 5 | 84 | 84 | 84 | 0 |
| All holdouts | 14 | 14 | 7 | 104 | 104 | 102 | 0 |
| All observations | 18 | 15 | 8 | 176 | 176 | 174 | 0 |

The [per-send counts](comparisons.tsv) agree for exact tokens and
for comparison after binary64 parsing (columns ending in `Value`).
Plain uses the unaltered 14-digit representation. Every positive
fraction differed. All 2,464 integers and 72 strings agreed. There
were no booleans, negative fractions or excluded exponents.
We found no evidence here about the operation producing the text
or the full live state. These measurements do not justify changing
statistics, play, recordings or the protocol.

## Count each repeated observation

* [Coverage](coverage.tsv) gives counts per study and for their
  unions. The full 2,712 leaves include 43 distinct fractional
  bit patterns across 18 full paths and 52 path and bit pairs.
  The 104 holdout fractions cover 26 patterns, 11 paths and 34
  pairs. Two armies with the same field name have distinct paths.
* A class means identical direct text, typed score tree and
  fractional vector. The same partition also identified whole
  Sync files here. Class A covers one recording used four times.
  The controller games each have two writers with identical
  scores. Class F spans a011 and a016. A missing socket is marked
  `-`. Counts of delayed reports apply to each writer separately.
* The [class counts](classes.tsv) measure one instance of each
  class. Weight by the number of comparisons in that class for
  observation totals. `subunit` means a value below one.
  `firstZero` means the ordinary first fractional digit was
  already zero. `separates` flags different predictions.
  Across all 18 reads 24 fractions were below one and 42 had
  an existing zero. Only classes B and C separate the rules.

## Evidence and repeatability

Reopen the recordings under the [fixed method](method.md).
The [reader identities](identities.tsv) bind the whole recording,
Sync stream, state stream, check stream, lanes and original
reader seal by SHA-256. Preserve each launch and use only the
unfocused own-build reader. The [L40](../L40/readers.tsv) and
[L41](../L41/readers.tsv) controls use rows ending in O. Compare
the six pairs to the [paired files](../L39/pairs.tsv) and
[original reads](../L34/reads.tsv). Use the [L35 sizes](../L35/starts.tsv),
[reports](../L35/checks.tsv) and [result clocks](../L35/readers.tsv).
L35 had private sealed recording hashes. Its earlier public tables
did not include whole-file hashes.

The first L35 scan counted all callbacks at the self-destruct
position. A moderator callback also appeared there. It stopped
before scoring the local case. Selecting the specific callback
and retaining the neighboring command resolved the ambiguity.
The other reader decoded commands and authority independently.

A second implementation streamed the frames and decoded table
keys by type. It rounded exact decimal coefficients using powers
of five. The first rounded integer quotients from binary rationals.
Both gave the same counts. The independent reader rejected 30
changes including edited final digits that preserved binary64,
other edits preserving only binary32, a duplicate escaped key,
a changed army, message order or socket direction, and altered
frames. It kept a valid exponential example visible and unscored.

Run `node --test spec/reference/fixtures/L42/decimal.test.mjs`
from the project root. The [decimal code](decimal.mjs) gives
0.010000000149012 and 0.0100000001490116 for a synthetic binary32
nearest 0.1. Both round back to the same binary32. The tests
also reproduce the [published L40 values](../L40/differences.tsv)
and check the public aggregates against earlier results. The
private sends and frame contents are required for a new raw recount.
