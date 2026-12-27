# T81 · Full matches on sim-31

**43 of 54 local Atlas recordings passed strict playback.** All 54 games
finished naturally. The [same-edition reader](fresh.tsv) reproduced
615,796 live states and 12,344 computed checks. The [277 army results](armies.tsv)
matched [sim-30](../T71/findings.md), with 138 victories, 139 defeats
and 85,217 builds. Each field reached its previous terminal beat.

## Where the recordings failed

Of 12,335 stored reports, 12,334 cover live checks. A02, A04, A17,
A32, A34, A35, A42, A46, A47 and A48 missed their last live report.
A39 added beat 6,700 after the live end at 6,699. Of four computed
checks after play, only that one was stored. The [run data](runs.tsv)
show 568 reports stored at the measured beat and 11,767 later.
A06 had the longest observed delay at 85 advances. The missing reports
have no observed delay.

Five fields changed strict status since sim-30. The last column shows
what changed in the new recording.

| Field | Last live beat | Advances on sim-30 | Advances on sim-31 | Report change |
| --- | ---: | ---: | ---: | --- |
| A31 | 10,011 | 10,012 | 10,012 | Gained live 10,000 |
| A35 | 10,355 | 10,370 | 10,356 | Lost live 10,350 |
| A38 | 9,299 | 9,310 | 9,300 | Dropped extra 9,300 |
| A42 | 9,355 | 9,368 | 9,356 | Lost live 9,350 |
| A46 | 9,467 | 9,468 | 9,468 | Lost live 9,450 |

A31 and A46 rule out predicting completeness from the last beat
and advance count alone. A31 stored 10,000 after advance 10,005.
A46 previously stored 9,450 after 9,466. The largest observed delay
on its new recording cannot tell us when an absent report was ready.

## Same results, different simulations

The [reader outcome files](outcome.tsv) and [warning counts](fresh-warnings.tsv)
matched sim-30 by field and role. The 2,024 server and 2,097 reader
warnings each include 60 selector failures on A29. Outcome files
summarize the armies. To compare actual play, use the separate
[server states and checks](compare.tsv).

On 30 fields the servers differed on 106,117 live states and 2,123
checks. A03 changed first at 6,506, with the first differing check
at 6,550. On all 30 the next scheduled check at or after the first
state difference also differed. A31 changed both at 8,050.
All intervals had equal length. Twenty-four fields matched throughout.

On A07, A14, A40, A52 and A53 some later states and checks matched.
For example, take the inclusive number of beats from the first
difference to the last live beat. Subtract the number of differing
states. A52 has 6,046 matching states in this span. Its corresponding
count for checks is 121. The totals cannot locate those matches.
Twenty-three of the 30 changed fields passed strict same-edition
playback. Four of the 24 unchanged fields failed it.

## Independent checks

Follow the [trial plan](README.md). Run `node --test series.test.mjs`
here to check edition and recording identities, timing, army outcomes,
warnings, and the state comparison by field. A separate review rejected
61 altered inputs and accepted all six table reorders. For each paired
request the difference in recording size equals seven bytes per
additional advance plus 23 per additional report. Check this relation
and the first differing scheduled beat again on [T86](../T86/README.md).
One exception rules out the respective prediction.

These trials used independent fields, fresh games and ordinary local
scfa-re recording. They do not measure cross-edition playback or an
ordinary FAF peer. The separate [producer experiment](../T73/findings.md)
used a different recorder.
