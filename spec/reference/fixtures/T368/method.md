# T368 | S08 slot 13 crossing

The first unequal state 17787 uses the previous sampled pose of
DEL0204 actor 0030000d. The selected point is Right_Exhaust slot 13
on 0,1,9,10,11,12,13. Surface 17.5, reference Y 17.99578857421875,
sim-92 Y 17.41306495666504. Compare T360 S08-17787-water.tsv for
the typed read, two branches and cursor. The separately selected
slot 3 is above water in both arms.

Both masks cover 20 slots. First apply AFold1 group 10, rate 1 held
at key 78. Then apply ADeath group 7, rate 0.5776302814483643, using
f32 additions of f32(rate times f32(0.1)). After 28 steps the phase
is 48.520931243896484, after 29 it is 50.253822326660156. The first
is the sampled pose, the second is the completed one. water-stages.tsv
gives exact XYZ WXYZ before and after each relative action. All 28
locals match both saved states and both builds exactly. Testing
ADeath02 and ADeath03 on this chain yields 28 unequal locals for each.
Both reference and sim-92 already bind ADeath exactly. Applying only
the corrected group 10 restores the measured height.

The retained units.nx2 model has 20 exact slots. Use fold-inputs.tsv
and fold-values.tsv for the eight unequal group 10 channels, including
9 through 12 in the sampled chain. The all-death files describe all 18
unequal ADeath03 group 9 tracks and the unprefixed death- files are a
same-side slot 3 subset. The water-inputs and water-values subset of
group 9 came from the alternate clock comparison. It is excluded from
the demonstrated slot 13 cause. Groups 7, 8 and 11 compare exactly.
del-reads.tsv records access counts across the ordinary and paired
prefixes and active-mixed.tsv pins all 40 generated comparisons for 9
and 10. They comprise 34 exact and six mutually absent. all-mixed.tsv
also includes the group 9 rows and should not be appended a second time.
The SHA-256 pins in active-signed.tsv bind both tested changes.

## Separate URS0201 access

reads.tsv records URS0201. Neither prefix through 17789 reads this model
or its actions. The complete S08 reference recording reads group 274
AWalk once and group 273 ATransform02 twice. Group 274 is absent in
sim-92. The unprefixed inputs and values give its 16 signed tracks
over 41 keys and 4 seconds. generated.tsv checks both prototype bindings.
The reference key metadata contains f32(i/10) seconds while the generated
metadata is zero. The duration and frame count agree. There is no
demonstrated timing effect for that metadata. Assess later observed
reads independently.

The baseline is sim-92 manifest
b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.
Compare T254 numeric slots, exact parent and signed binary32 records
with V2 interpolation. Reuse the T366 relative action convention and
little-endian digest expansion. Original inputs and snapshots remain
private.
## S08 21886

With the DEL0204 fold correction installed, actor 0050004c XSL0202
crosses the waterline on slot 11. xsl-stages.tsv checks the previous
and current locals and world transforms on 0,1,4,9,11. Group 420 is
held at 70 and group 419 at 48, both with all 17 slots enabled.
The 20 saved local poses all match the measured action inputs. The
previous Y gives the actual branch at 17.505643844604492 in the
reference versus 17.4550724029541 in the candidate. The current Y
17.496116638183594 in the reference is already on the other side.
Correcting group 420 restores both measurements. The nine changed
tracks are xsl-420-inputs.tsv and xsl-420-values.tsv. No changes are
needed to groups 417 through 419. Group 421 walk differs only on
slot 7 outside the selected chain, included as separate evidence.
