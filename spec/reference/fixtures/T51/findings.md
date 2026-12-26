# The result and the recording are separate observations

The three [control runs](controls.tsv) supplied 34,806 complete Sync frames. Each lane file accounted for every byte, including both shutdown rows. All 18 [army results](outcomes.tsv) and the first true GameEnded events matched the live server. The extra observation preserved every state and check from each ordinary reader, including its own shutdown rows. No desync was reported in these three playbacks.

| Field | Armies | Live states | Reports | GameEnded | Last victory update | Recording |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Arsenic Ford | 2 | 4,124 | 83 | 4,123 | 4,093 | Strict pass |
| Albatross Cut | 8 | 18,372 | 368 | 18,371 | 18,341 | Strict pass |
| Foghorn Crown | 8 | 12,304 | 247 | 12,303 | 12,273 | One advance short |

In each run the winning army or armies received their last victory update 30 beats before GameEnded. Earlier defeats remained observable. A scan of only the final frame would have missed the individual outcomes.

The first two recordings are the production controls in the [reconstruction comparison](../../../reproduction/README.md). The [second 25 ms Foghorn Crown](../T49/findings.md) recording still fails strict validation. Its last reported check arrived before the last recorded advance, and all results and the actual end matched independently. That narrower fact does not justify accepting another recording on the basis of its length.

Run the [portable evidence tests](controls.test.mjs) and [synthetic rejection suite](../../../../tests/outcomes.test.mjs). The [reader](../../../../tools/replay/outcomes.mjs) decodes the native lane and frame outputs. The [second complete series](../T52/README.md) collects both observations separately.
