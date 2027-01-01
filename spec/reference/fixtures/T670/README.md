# T670 · Aeon and Cybran passengers under fire

Run `incomingOther` in the [differential driver](../../../../tools/differential/README.md)
with [these requirements](../../../changes/2027-01-01-other-passengers.md).
Keep the order of [the eight runs](schedule.tsv). Confirm [script and
recording identities](reference.tsv) before comparing sim-128 and the
[T671 interventions](../T671/arms.tsv). Both arms of all four pairs
agree through the live limit. The baseline still differs in 5,665
markers. The full correction recovers all markers.

[Events](events.tsv) retain the tick and row order. Expand each frame
using [its index](frames.tsv). The frame binds [playback](clocks.tsv),
[bodies](bodies.tsv), [ordered attachment readings](points.tsv),
[weapon targets](targets.tsv) and [beam state](beams.tsv). The
[decoder](../../../../tests/helpers/incoming.mjs) reproduces both
this set and [T672](../T672/README.md) from these tables. Distinguish
an observed target match from a prediction about an unseen acquisition.

The original early UAL0001 probe lacks beat 350. Its [fresh pair](repeat-reference.tsv)
retains [all 16 checks](repeat-checks.tsv) and matches the original
through the [observed interval](repeat-primary-comparison.tsv).
Keep the two recordings separate. Check post-playback [tails](tails.tsv)
independently of live agreement.
