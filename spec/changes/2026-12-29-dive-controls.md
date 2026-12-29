# T430 · UES0401 opening controls

The [dive trial](../reference/fixtures/T426/README.md) measured
1,785 incorrect point observations and identical states on UES0401.
The first unequal component is slot 1 forward X at tick 6.
This precedes the first order. Model resolution selects the FAF
provider and scale `3db851ec`. Change the two positively read
generated actions. Retain the provider, the third opening action,
all death actions, collision behavior, orders and independent visuals.

The unit creates opening controls in groups 186, 187 and 188 in
that order. The observed start uses the Water layer. The initial
rate −1 switches to +1 on Water. Down at script tick 9 reverses
the controls. Top at 260 restores forward travel. Retain the
engine clock, including holds, interpolation and transition order.

* Group 186 uses [slots 1–4](../reference/fixtures/T430/ues0401-186-dive-inputs.tsv)
  and [91 samples per control](../reference/fixtures/T430/ues0401-186-dive-values.tsv).
  Keep the root, replace B01 in place and append B02, B03 and B04.
* Group 187 uses [slots 9, 10 and 44](../reference/fixtures/T430/ues0401-187-dive-inputs.tsv)
  and [93 samples per control](../reference/fixtures/T430/ues0401-187-dive-values.tsv).
  Keep the root, replace Back_Panel and append AA_Platform then AA_Point.
  Slot 44 contributes its own motion under 10. The first difference from
  frame zero occurs at sample indices 1, 32 and 34 respectively.

Use V2 measured event decoding. Resolve each table by the declared
model, scale, action, name, slot, parent, signed rest and channel digest.
Each of XYZ and WXYZ is a binary32 word or an ordered column. Expand
a single word over the frame count. Reject unknown or unused inputs,
wrong lengths, altered signs and changed timing. Emit unscaled local
values. Scale translation once at consumption. Preserve the signed
rotation and the unchanged root. Keep the declarations for these
numeric slots separate from overlay-specific reconstruction names.

Test the complete 294 observed ticks on both arms. Require exact
world XYZ and forward on all 69 slots and preserve all live state and
ordered results. Test the earlier and corrected controls separately.
Verify both independent encoders and repeat against the installed build.
A matching point sample cannot by itself establish a state recovery.

## Reconstruction

[Clock estimates](../reference/fixtures/T430/ues0401-phases.tsv)
come from fitting the sampled motion. Tick 5 uses the rest pose.
Advance binary32 seconds by binary32 0.1 before each sample from
6 through 9, subtract from 10 through 260, then add through 298.
Clamp individually to each duration and zero. The small residual at
tick 13 is `32800000`. Each frame coordinate is seconds multiplied
by the binary32 ratio of the last frame index to duration.
At tick 275 the third clip is held at its end. Both others reach
their ends at 291.

At each joint, compose each interpolated key with the inverse
unscaled rest. Scale the resulting translation and compose the
delta under the accumulated local transform. [Intermediate stages](../reference/fixtures/T430/ues0401-stages.tsv)
separate all three applications. The effective root Y offset descends
in steps of 0.1 from 102 to 106 and holds at −0.5. Ascend from 172.
Binary32 subtraction leaves a small residual at 176 before zero.
The observation does not distinguish equivalent slider orderings.

For twelve slots over 294 ticks on each of two providers,
[the reconstructed controls](../reference/fixtures/T430/ues0401-order.tsv)
explain 7,056 of 7,056 measured XYZ and forward tuples.
Reversing the controller order loses 366. Composed intermediate
quaternions are calculated values. The probe directly read body
orientation, point XYZ and forward.

[The isolated two-action change](../reference/fixtures/T430/sim-97.tsv)
restores all 1,785 different observations across 20,286 point reads.
Both recordings already matched the live states. Tails remain different.
