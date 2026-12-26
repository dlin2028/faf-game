# Four new matches and eight readings of earlier games

The [recoil and muzzle corrections](../verification.md) cleared the attachment warnings in the four **new** matches. Three recordings passed strict playback. Glasswater Narrows lacked the report at 13,200, three beats before the end, even though its reopened state and computed check streams matched the server. Across all four matches [50,212 live states and 1,006 computed checks](fresh.tsv) agreed. There were 1,005 recorded reports. Juniper Fault still produced one AI fault on each side. [Other engine warnings](fresh-warnings.tsv) remain.

| Field | First state differing from sim-19 | End in sim-19 | End in sim-22 | Winning team in both |
| --- | ---: | ---: | ---: | ---: |
| Glasswater Narrows | None | 13,203 | 13,203 | 2 |
| Juniper Fault | None | 11,799 | 11,799 | 2 |
| Lacuna Basin | 9,561 | 13,275 | 13,347 | 2 |
| Amber Scallop | None | 11,859 | 11,859 | 2 |

[The comparison](compare.md) used identical match bytes for each pair. Lacuna Basin differed in 3,715 shared states. Of 266 common checks, 74 differed starting at 9,600. It also had 72 additional live states and one further check. Production counts changed. The [other three pairs](revision.tsv) had identical live streams. Several resources changed after sim-19. This comparison cannot isolate the cause to a single one.

## Historical readings

All eight [sim-11 playback attempts](history.tsv) reported mismatches and exited with status 1. Each used the original unchanged recording, first with the six models from the later edition over the old provider, then with the entire new provider. The intervals in [differences](differences.tsv) separate live and shutdown comparisons. No reader's own end beat proves agreement with the original.

| Field | First live state difference, six models | Reported mismatches, six models | Reported mismatches, full build |
| --- | ---: | ---: | ---: |
| Glasswater Narrows | 9,293 | 91 | 246 |
| Juniper Fault | 9,526 | 72 | 220 |
| Lacuna Basin | 11,533 | 40 | 238 |
| Amber Scallop | 7,016 | 95 | 185 |

For the full Juniper Fault reader, an additional computed difference at 11,800 fell in its shutdown samples. The original report followed 11,806 advances and produced [no corresponding warning](notices.tsv). On Lacuna Basin with the six replacements only XAA0202 and UEB2304 had [positive reads](reads.tsv) among the six. One attachment error survived that configuration. [C09](../../T50/README.md) tests its identity.

[Build identities](builds.tsv) and [warning counts](history-warnings.tsv) apply only to these runs. They cannot certify playback by the installed FAF 3840 peer.
