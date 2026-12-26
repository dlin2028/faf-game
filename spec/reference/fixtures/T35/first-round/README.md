# Four bindings across eight historical and four fresh trials

On the original sim-11 recordings, restoring the first four [attachment requests](../../../../changes/2026-12-26-atlas-bindings.md) changed subsequent play. The isolated layer consists of five generated model files. The other test uses the full sim-16 build. The fresh games ran on sim-17 after the ordinary trial launcher rejected a stale sim-16 build recipe. The six files changed between these versions concern the picker, launcher, recording browser and notice. Every content file hash is identical. See the [three manifest identities](builds.tsv).

| Field | First changed state with layer | First changed check with layer | Old end | End with layer | Full sim-16 reader end | Fresh sim-17 end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Glasswater Narrows | 9293 | 9300 | 15611 | 15611 | 13203 | 13203 |
| Juniper Fault | 9526 | None | 14227 | 14227 | 11799 | 11799 |
| Lacuna Basin | 11533 | 11550 | 13535 | 13283 | No end | 14127 |
| Amber Scallop | 7016 | 7050 | 12291 | No end | No end | 13143 |

The two brief changes in [Juniper Fault](differences.tsv) affected 24 states between scheduled checks. The native reader reported zero mismatches for that layer. In contrast, the full sim-16 playback of the old recording differed on 221 computed checks and reported 220 mismatches. The [unreported difference](notices.tsv) occurred at beat 11800, one beat after the new ending. The original command occurs after 11806 advances. The reader had already stopped by then. The [historical results](history.tsv), [reads](reads.tsv) and [warnings](history-warnings.tsv) retain each comparison individually.

In [fresh matches](fresh.tsv) all 52,276 live states and 1,047 computed checks agreed with playback. Three recordings passed. Glasswater Narrows omitted the final report at 13200, leaving 264 of 265. The [timing experiment](../../T43/README.md) follows this result. The four games ended with a team 2 victory. The [server and reader warnings](fresh-warnings.tsv) include two remaining lookup failures in each of the last two cases.

[Follow-on observations](../../T41/README.md) attribute the calls reached by the isolated layer. Their results differ from what a fresh game may encounter. Use the [reporting procedure](../../T33/reporting.md) and run `node --test results.test.mjs` in this folder.
