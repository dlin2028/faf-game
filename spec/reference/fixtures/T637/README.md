# T637 · Death followed by a live replacement

Run the `storm` family on the [derived Syrtis field](../../../changes/2027-01-01-storm-replacement.md).
Use the first two generated cases here. The [profile](profile.tsv)
and [reference receipts](reference.tsv) fix the scenario, seed 9821,
scripts and recordings. See [T638](../T638/README.md) for the other seed.
The terrain and save are generated inputs. This diagnostic has its own
scenario name, sandbox settings and script.

## Measured sequence

The dying XSL0401 selects group 435. The [action](channels.tsv)
contains nine measured controls with [local bindings](inputs.tsv).
Start with the signed values in these tables. Evaluate the [clock](clocks.tsv)
at the callback, including reverse or held samples where present,
and reproduce the 280 [composed frames](stages.tsv). Keep the 96
[attachment requests](attachments.tsv) and [random returns](draws.tsv)
in event order. The replacement XSL0402 appears at tick 69 and starts
its beam at 70. Check the [replacement path](storm.tsv),
[impacts](impacts.tsv) and [damage callbacks](damage.tsv).
Use [T636's marker encoding](../T636/README.md) in
[observations](observations.tsv).

## Isolated changes

Use the [loads](loads.tsv) to identify what ran and [intervention
identities](layers.tsv) to confirm which inputs differed. On sim-124
the first [difference](paths.tsv) is root X on tick 10 at marker 160.
240 periodic readings, 17 burst readings and 194 replacement readings
differ. Restoring the full action alone leaves 194. Correcting only
the replacement point leaves 257. Both together recover all 451.
See [component comparisons](comparison.tsv) and [all six pairs](arms.tsv).

All pairs agree through the cap on 221 states and views, 15,596 ordered
entries, five checks and stored reports and 432 common markers.
The full pair agrees on all 3,018 observed markers. The correction
does not recover a failed live check here. End-of-reader output differs.
