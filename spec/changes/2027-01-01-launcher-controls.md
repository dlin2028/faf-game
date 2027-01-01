# T645 · XEL0306 damage points during mobile launcher operation

Reconcile [T644](2027-01-01-mobile-launcher.md) on sim-126. Compare
the model rest tree and generated AOpen and ALoad first. Keep the model,
visual geometry, 14 numeric slots and local labels unchanged. These are
the two actions already consumed in T137 and each T644 recording.

## Independent reconstruction

Match the [measured controls](../reference/fixtures/T644/inputs.tsv) by
group and slot. Reject a changed parent or name, incorrect scale or rest
bits, duplicate or missing binding, unrecognized group, nonfinite input
or a mismatched frame count. Decode [seven columns](../reference/fixtures/T644/channels.tsv)
per row. A single binary32 word holds for every frame. A comma-separated
sequence describes one value per frame in order. Calculate the channel
SHA-256 over XYZ then WXYZ as little-endian binary32 in frame order.
Confirm every digest before binding.

For the full intervention on the diagnostic build use numeric slots 1
through 9 in order, each with its existing independent model label.
For 313 take 46 samples covering 1.5 seconds. For 312 take 106 over
3.5 seconds. Preserve the timing and interpolation of the independently
generated actions. Bind neither the root nor 10 through 13. Slots 8
and 9 inherit slot 4, as do outlets 11 through 13. Preserve a signed
constant sample even at rest. Omitting a nominally stationary channel
can change a relative rotation after rounding. Apply the ordinary
additive opening controller first, then the reload controller where
active. Preserve held, missing, reversed and fractional samples.
The engine owns controller order, aim, charge and firing. No script
or runtime correction is permitted in the measured candidate.

## Falsification

Compare the base to an opening-only subset at slots 3, 4 and 9, then
to the complete pair. Keep prior slot 4 on the reload subset control.
Measure actual damage requests, every sampled parent and endpoint, the
three-shot salvos, health transitions, marker order, draw count and
all native state and check comparisons. Require a full match under
the complete intervention. Reject a position-only check, a missing
sample, an unexpected callback and a successful probe that changes the
ordinary result. Test an omitted slot 2 even though it looks stationary.
Keep the original 35/45/55 expectations confined to T137. Qualify
additional selections before extending claims about individual slots.
These results cannot demonstrate a live desync or a public lobby win.
