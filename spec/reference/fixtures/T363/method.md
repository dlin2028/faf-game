# T363 | S43 UES0201 death action

T360 S43 uses native replay 2f07ca33b3b2978e50622ff13813f4137632fe2b2671e6eb8a7ca35ae117a6a3.
Prefix d81b28234932300ea82f257f1c47bf3fd9ffbfb44246294953e0c2ae99bc2646
matches 19,724 original live states and 395 checks through 19723.
The original reader has one group 176 ADeath02 read. Compare the
sim-92 focus over manifest b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.
Use T360 for ordered events. No new native runs were made for T363.

Keep the three equal-weight death choices separate. Preserve groups
174 and 175. Only UES0201 root 0 under the body is bound in 176.
Preserve all 39 slots, rest, duration 41b11111 and 1,329 keys.
Use T272 inputs.tsv and values.tsv for this root. Repeat singleton
columns, preserve signed binary32 and check the little-endian XYZ
WXYZ digest. The generated 47,912-byte action
685193db20c1b2f5c573c40a585fde5ba0d0aa9beb3aa78e4f9223ed02c210d0
matches every signed key. mixed-93.tsv verifies one exact and 38
absent bindings against the retained units.nx2 model.

Use T327's nonlooping seabed test. Both 19723 snapshots have a
39-slot mask enabled, rate 1, seconds 8.199995040893555 and phase
491.99969482421875. Add binary32 0.1 per advance, cap at duration
and multiply by the rounded 60 frames per second. Use V2 interpolate,
join with inverse unscaled rest, scale the delta XYZ by 3db851ec,
join with scaled rest, then compose with body. The four prior and
current saved locals match exactly in stages.tsv. The paired random
blocks also agree at cursor 558.

The watcher tests root 0 once per tick after waiting. World Y minus
binary32 0.2 must be at or below terrain Y plus terrain offset.
Reference advance 80 gives 15.145158767700195 above the floor
15.076166152954102. The first crossing is advance 81 at
15.056400299072266. Wreck 2ff00018 appears on advance 82, state
19723. Sim-92 gives 17.08236312866211 at 81 and never crosses.
Its endpoint at advance 222 gives 15.675000190734863.

Animation completion can set the same stop flag. A wake after the
endpoint followed by watcher exit is consistent with the reported
142-beat delay. Its precise scheduling was not traced. Late sim-92
rows project the same body through the cap and two held updates.
Only populated savedLocal values are direct samples. Preserve the
ordinary sinking effects, including random slot, surface branch
and conditional lifetime draw. Check ordinary S43 through all
24,644 live states, 493 checks and results. Retain the S50 group
174 regression.
