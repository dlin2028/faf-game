# T452 · Prevent a takeoff action from binding unrelated sockets

The [T444 controls](../reference/fixtures/T444/README.md) supply the
positions needed by UEA0104. Sim-99 also resolves the two new
generic names `Lug6` and `Lug7` on XEA0306, which loads the same
takeoff file. The T384 shield probes first deviate at tick 30 on
entity 1048580, slot 6. The active and inactive runs differ in
2,640 and 280 ordered observations. All 401 states and nine
checks match in each run. The available names matter
even when the numeric slots are correct.

## Required bindings

The shared action groups 120 and 299 refer to one takeoff file.
The reference produces zero bindings for that action on XEA0306.
Its slots 6 and 7 are children of 4, independently controlled
by group 300. The two UEA0104 slots are children of 1. Use the
verified selector identities `Back_Right_Leg_B01` for UEA slot
6 and `Back_Left_Leg_B01` for UEA slot 7. Preserve the existing
numeric bindings, parents, signs and frames at generated track
indices 62 and 63. No motion or body changes are needed.

Start with the six-file sim-99 revision. Change only these two
UEA0104 joint identifiers in its primary model and the two
corresponding names in its takeoff clip. Require unique names
per model and action. Keep the 68 generated UEA takeoff and
120 XEA unfold bindings. Neither cross-pair may resolve a
channel. The remaining two of the 70 measured UEA takeoff
channels are outside this intervention. Retain every prior
installation and its evidence.

## Reproduction and falsification

Verify both independent encodings against the baseline and
compare the normalized designs after reversing only the two
renames. Test a private two-file change on the existing shield
air batch and the T444 ordinary and probed carrier flights.
Retain every script, command and native hash. Require both
XEA probes and every transport case to match ordered samples
and all live streams and report any missing checks separately.
A positive control must recover the first difference on the
unchanged sim-99 installation. A naming-only intervention may
address an observation mismatch without improving live states.
Test the expanded installation before publishing a new score.
