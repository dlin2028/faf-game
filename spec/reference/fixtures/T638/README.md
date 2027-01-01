# T638 · Second destruction path

Run the last two cases of `storm` with the same derived field and
script as [T637](../T637/README.md). The [selection](selection.tsv)
uses match seed 9828 to reach group 436 naturally. Confirm [profile](profile.tsv),
[identities](reference.tsv), [loads](loads.tsv) and [pins](pins.tsv).
Retain every random call under the [second-branch contract](../../../changes/2027-01-01-storm-variant.md).

## Expected behavior

Decode the eight [controls](channels.tsv) by their [bindings](inputs.tsv).
Check [clocks](clocks.tsv), 276 [intermediate and final frames](stages.tsv),
[attachment requests](attachments.tsv) and all 945 [draws](draws.tsv).
The [replacement](storm.tsv) appears at tick 68 and starts its beam at
69. Verify 39 starts, 80 [contacts](impacts.tsv) and 11
[damage calls](damage.tsv). [Observations](observations.tsv) use
[T636's encoding](../T636/README.md).

On sim-124 the first [difference](paths.tsv) is root X at marker 160
on tick 10. Of 448 unequal readings, 236 are periodic poses, 17 are
burst samples and 195 belong to the replacement. The [action alone](layers.tsv)
leaves 195 unequal readings, the replacement point alone leaves 253
and both changes together restore all 448. The complete probe agrees
on 3,043 markers. All [six pairs](arms.tsv) retain 221 live states
and views, 15,744 entries, five checks and stored reports and 432
common markers per run. This is a second measured pose correction.
The shutdown output remains a separate comparison.
