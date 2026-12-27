# T81 · Same-build sim-31 recordings

Use the [T71 trial](../T71/README.md) on the new
[sim-31 assembly](../../../forms/sim-31/edition.json), comparing each
field with its own sim-30 [recording](../T71/fresh.tsv). Use the
same pinned production builds of the scfa-re server and reader. Keep
the experimental T69 and T73 recording logic out of both. Use the
[unchanged groups](../T52/batches.json), roster, plan, seed, command
lead, limits, watchdogs and end conditions. Use separate, fresh
directories for all attempts.

Extend the runner's explicit edition selections with sim-31. Pin the
manifest to the published record before starting any simulation.
Keep sim-26 as default and the only version for either lead trial.
Use `node tools/atlas-trial.mjs <installation> <new-output> <batch> --edition sim-31`.
Run each group once. Keep failed attempts, and document host
interruptions and any attempts to repeat a group separately.

Recompute every strict replay verdict and the independent army
outcomes. Count missing or post-result reports as failures even if
the game ended normally. Compare each live state and check with
sim-30 through the common live interval. Keep distinct counts of the
unshared states and checks. Record the first difference and the
effects on terminal beat, winner, faults and warnings. Keep these
new matches separate from playback of the previous edition and from
[the four short reference comparisons](../T80/README.md). This is
a local test on the independent Atlas fields.
