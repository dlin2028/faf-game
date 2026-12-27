# T86 · Full-capacity sim-32 trials

Repeat the [T81 plan](../T81/README.md) on the [sim-32
assembly](../../../forms/sim-32/edition.json) for all 54 independent
Atlas fields. Verify its manifest SHA-256
`fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e`
before every batch. Extend the explicit edition check with sim-32
for the eight full-capacity batches. Keep the default, lead trials,
selection errors and previous manifest pins unchanged. Run each
group once in a new directory with
`node tools/atlas-trial.mjs <installation> <new-output> <batch> --edition sim-32`.
Keep all retries and rejected runs separate.

Require the [same roster, seed and settings](../T71/README.md) and
the original pinned native server and reader. Compare live states,
every scheduled check, native command and report placement, per-army
outcomes and timing boundaries. Confirm the strict replay verdict
from the recorded bytes. Distinguish a missing report from a state
disagreement and record shutdown differences. Compare each live game
with the corresponding [sim-31 trial](../T81/README.md) through the
shared live interval. Record extra states and checks on either side.

In addition, inspect A29 for the [five previously failed effect
requests](../T79/attribution.md). Count any occurrences in the live
game and reader logs separately. Check whether the corresponding units
were actually present before interpreting any absence. The [T85
interface checks](../T85/README.md) apply to short fixed recordings.
This separate series cannot certify gameplay on an original field
or interoperability through the FAF service.
