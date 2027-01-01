# T742 · Two additional AI settings on generated maps

Extend the [T677 playback check](2027-01-01-seven-fields-129.md) with
two ordinary games omitted from its original panel. Preserve the fifteen
games and four reads per game in that result. Keep the new receipts
and summaries separate. Use the T677 sim-129 Player and relocated
Independent installations as the first two readers. Accept a later
installation only through a verified whole-manifest profile.

| Source | Game | Options to distinguish | Last live beat | Reports |
| --- | --- | --- | ---: | ---: |
| [T531](../reference/fixtures/T531/norush.json) | norush | One minute of no rush, explored, cap 1,000, no prebuilt units | 6,631 | 133 |
| [T541](../reference/fixtures/T541/open.json) | open | Prebuilt units, no fog, cap 250, immediate combat | 18,275 | 366 |

## Reproduce and reject

Take each unchanged reference and Player recording from its private
archive. Match byte length, full digest, header and command-region
identity before launch. Require the map inputs, settings, armies, seed,
order stream and report positions of the matching writer. Select the
case by recording identity. Never select from map, army count, clock
or game name alone. Verify again after use. Do not substitute the
default configuration or synthesize a missing report.

Use the [grouped procedure](2027-01-01-grouped-neroxis-reads.md) with
the existing scfa-re engine. Compare every completed state, each
computed check and its stored recording row, the two later states,
results, faults, mount and input records. Across the eight reads expect
99,632 live states, 16 later states and 1,996 stored checks. Distinguish
previously measured faults from desyncs. Reject an altered options table,
a digest from a different writer, an incorrect report offset or a
first unequal state. Preserve a blocked or missing run separately.
Extend the negative control with the first unequal state between the
default and no-rush games, without inferring a sole cause from the
settings. These tests establish local playback for those options only.
