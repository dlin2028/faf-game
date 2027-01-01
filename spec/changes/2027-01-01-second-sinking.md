# T652 · URS0201 second sinking action

## Scope and observations

On the T648 early 9828 Syrtis pair the dying ship selects group 272.
At script tick 180 its effect reads the position of numeric slot 34.
Across 0 → 3 → 15 → 34 the last three forward directions differ on
sim-127. Every requested XYZ, branch, ordered gameplay entry, check and
live state already agrees. Restoring the local rotation of slot 3
alone accounts for the three direction changes. The tests did not
establish another gameplay desync or a change in the returned XYZ.

The already loaded action lacks sixteen local controls. The screened
parent tests establish a rotation contribution to child positions on
eleven of these paths for at least one integer phase. Five showed
no position change under that test. Neither observation establishes
which other consumers execute in a match. Retain the scope distinctions
for the effect path, the separate 44 probe and unseen paths.

## Independent assembly

Use the screened functional tables from T648 for group 272 only. Keep
the generated anchors and their current names.
Numeric aliases Lug7, Lug9, Lug19 and Lug22–Lug25 have bindExact 0.
Require their existing generated names, parents and rest words. Do
not rename them. The nine other named bindings have bindExact 1.
Match by numeric model
slot, parent, scale and local rest XYZ and WXYZ. Keep the existing
root and slots 2, 4, 5, 6, 8, 10, 17, 18 and 20 of the generated
`urs0201_asink03.sca` in their current order. Append local simulation
inputs for 1, 3, 7, 9, 11–16, 19, 21–25 in ascending numeric order.
Use the same generated binding for a slot as the generated model.
Require distinct bindings, 1,303 samples and duration word 41ad999a
in seconds. Use X,Y,Z in model units and QW,QX,QY,QZ as the
binary32 local inputs at each integer sample, retaining signed zeros.
Reject missing columns or samples, duplicate inputs, nonfinite words,
wrong model or group, mismatched clocks or a changed parent.

Do not reinterpret these inputs as world poses. Use scfa-re for
fractional playback, masks, local composition and bone traversal. Do
not modify the other sinking action, recoil, the model, aim logic,
random draws, effect timing or the early and late tests. Never import
the reference model, clip, visual geometry or original script.

## Checks

Compare the five recorded pairs first on installed sim-127 and then
on an isolated generated action. At tick 180 require the position and
forward values at 3, 15 and 34 on early 9828. Withhold the 3 control
as a negative test. Keep the other four group 271 pairs as controls.
Compare ordered events, all live streams, disappearance and the
requested effect point separately from direct sampling. Verify the
generated tables at every integer phase. Preserve the first unequal
read where one exists. Report unobserved fractional phases and
unreached branches separately. Qualify an installation only after
verification against the wider replay set.
