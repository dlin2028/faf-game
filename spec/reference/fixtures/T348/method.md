# T348 | Gradual shoreline crossing

This is an additional T305 pair with immutable T347 controls.
Use the independent 256-square Actor Lab flat encoding, same seed 9821,
same two start markers, water surface Y 12 and uniform terrain type.
Change only ground height samples. For every integer X and Z from 0
through 256, ground is 16 through Z 128, drops by 1/4 per unit Z to
4 at Z 176 and stays at 4. Encode 128 times the height in each
little-endian 16-bit sample, X fastest, first sample offset 50.
Check Y 16, 12, 9, 4 at Z 128, 144, 156, 176. Pin field.tsv.

Use the T347 shore actors and order, one per X as in drivers.tsv.
Spawn Y 16 in Land at 5 facing +Z and hold fire. At 12 clear and
move to Z 156 on surface height. At 180 clear and move to Z 120 on
dry ground. At 325 clear and stop. End 364. Compare through 365.
Use the same ordinary and measured marker semantics as T347 including
actual body, terrain, surface, layers, motion callbacks, collision
bounds and the listed attachment paths. Preserve exact order and
binary32 values. Score actual Land to Water followed by Water to Land,
and observed dry to wet to dry depths corroborating that path. Record
event and sampled ticks separately. Z 144 is geometric equality of
surface and ground. It does not set an assumed layer event tick.
Water height can differ from the motion height. A partial transition,
refusal or missing callback is distinct from a full observed return.

Eight prior dry/slope actors in T347 and the four T347 hard-drop
attempts remain separate observations. Do not count gradient or
layer motion as a terrain-type change or an unobserved contact.
