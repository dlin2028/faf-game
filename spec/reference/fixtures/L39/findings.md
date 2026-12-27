# L39. The six native pairs agree on command bytes

The [offline comparison](../../../../tools/native-control.mjs)
accepted both writers of each private Silence Ridge control.
The decoded setups agreed, including key types. The raw headers
differed. No pair had identical whole files.

| [Pair](pairs.tsv) | Mode | End beat | Move | Delayed self-destruct | Header bytes that differ | Reordered tables |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| a003 | Automatic | 275 | 118 | 115 | 420 | 6 |
| a004 | Automatic | 271 | 118 | 114 | 421 | 6 |
| a011 | Custom | 311 | 109 | 155 | 1,250 | 5 |
| a012 | Custom | 311 | 111 | 156 | 1,250 | 5 |
| a016 | Custom with logging | 311 | 111 | 155 | 1,250 | 5 |
| a017 | Custom with logging | 315 | 111 | 156 | 1,250 | 5 |

Move and self-destruct positions count earlier Advances. The end
beat is an independent input from the native Sync reading. See
[automatic](../L34/method.md), [custom](../L36/method.md) and
[logged](../L37/method.md) protocols. Both directions of each setup
use the same [comparison rules](method.md).

At each of the 40 [report beats](reports.tsv) the two command
sources supplied the same value. Of the 80 deliveries, 74 occurred
at the referenced beat. Source 1 was one Advance later on a011 at
beats 100, 150, 200, 250 and 300 and on a012 at 300. Each writer
contains both sources. The digest column gives the 16 bytes in
recording order.

## Verification

A separate decoder read the 12 raw files to physical EOF and
constructed its own comparison before seeing the checker receipts.
All 292 scalar fields, key sets, types and array orders matched.
The raw files retained their initial hashes. The CLI and the API
agreed on all six pairs. Reversing the files reversed the identities.
Comparing each file with itself yielded an explicit identical result.

Each pair rejected 15 controls, including the other mode, invalid
end limits, another pair, changed or truncated commands and both
files under four other reader profiles. The [synthetic tests](../../../../tests/native-control.test.mjs)
also change individual authorities, deadlines and callback payloads.
Use [the reader guide](../../../../docs/reader.md) for the command.
The [public checks](evidence.test.mjs) reconstruct the schedule and
record totals from the screened receipts.

The comparison does not run a recording. It cannot identify the
writers, establish the supplied terminal beat, show the results
of the orders or verify any live state. Both installations used
the local scfa-re adapter setup. Service access and an unmodified
FAF 3840 peer remain separate tests.
