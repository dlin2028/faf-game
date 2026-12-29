# T435 · UAL0303 fold at its starting frame

At T423 S30 beat 20,149 a water effect reads slot 5 of a dying
UAL0303. The previous skin on entity `302000c2` (unit record
`002000ed`) supplies Y
17.557491302490234 in the reference and 17.495437622070312 on
sim-97. The level is 17.5. The saved random cursors differ by
three words. A second point on a different actor has unequal
height but equal wait. Retain both observations.

Keep the signed rest, parent 0 and model scale `3f333333`.
Use group 88 at rate −1, time and phase zero on the observed pose.
The action is still contributing at the clamp. Replace its 76
signed samples for slot 5 in the existing generated `Lug5` binding.
Verify the binding and full channel digest against V2. Preserve
group 87 at phase 33. It controls the root on this path, with no
track for slot 5. Keep every other action, duration, order,
controller and surface unchanged.

Check the two world positions, then replay S30 without probes.
Keep effects on later states, scheduled checks, missing suffixes
and timed army results separate. Repeat the existing transfer and
cargo-loss cases. No selection, wait or random value should be
forced by the recording.

## Observed result

The [single correction](../reference/fixtures/T435/single.tsv)
moves the first unequal state from 20,149 to 30,262. The
[thirteen-file intervention](../reference/fixtures/T435/combined.tsv)
reaches the same boundary. Only six [available files](../reference/fixtures/T435/combined-files.tsv)
received positive reads. Each intervention leaves 11,410 unequal
states, 228 checks and zero of eight results at their reference
beats. Neither reader reached the reference terminal event. Keep
this later failure separate from the [first operation](../reference/fixtures/T435/S30-20149.md).
