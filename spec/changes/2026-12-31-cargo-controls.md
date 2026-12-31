# T501 · URL0303 sinking controls

On [T500](2026-12-31-cybran-cargo.md) sim-106 agrees through beat 500
with zero scouts. With one scout it first diverges at 273 (first
unequal check at 300). With three scouts it first diverges at 274
(first unequal check at 300). Both failures occur on the ordinary
and observed recordings. Keep all six inputs.

## Two discriminating tests

* In the one-scout case draw 19 selects slot 13 on script tick 270.
  The path is 0 → 3 → 8 → 13. The reference at 12.138906478881836
  and the candidate at 11.842609405517578 are on opposite sides
  of water height 12. Both reach the same offset and draw 20. The
  reference next requests a float in [0.4, 1]. Sim-106 inserts an
  integer draw in [50, 200], returning 90. The slot 0 XYZ on 272
  still agrees. Vary just the path's three non-root channels on
  the death action (257), then the held fold (258), then both.
  Require the actual slot 13 XYZ and direction, ordered calls,
  wreck timing, continued presence and ordinary replay checks.
* In the three-scout case, on script tick 267 the sinking projectile
  starts with unequal XYZ and WXYZ. Draws still agree at the first
  unequal state. First test only slot 0 of group 256. Check projectile
  initialization and the slot 0 read on tick 274 before crediting it.
  Check the later read of 20 and the first unequal random call.

## Combined test

Use only the [measured inputs](../reference/fixtures/T500/inputs.tsv)
and [signed controller values](../reference/fixtures/T500/values.tsv).
Decode model XYZ and WXYZ as binary32, repeating constant components
for every inclusive frame. Require the V2 group and little-endian
frame digest. Each affected track retains its current numeric selector.
Replace existing tracks at the same index and append missing ones
in increasing numeric slot order. Groups 256 and 257 take 31 frames
in one second. Group 258 takes 61 frames in two seconds. Preserve 259.
Compare all three actions once the individual effects are known.

Independently correct level-zero Lug21 from parent 0 to 13 using
its measured local XYZ WXYZ. Require an existing leaf at 21. Update
its inverse bind through the measured parent. Preserve the scale word
`3e19999a`, all other binds, geometry, levels and runtime scripts.
Keep mask order and fractional phases. Apply the held fold before
death in the measured schedules. No observed removal by 499 means
only presence at the final sample.

Distinguish recovery of every live stream and check from recovery of
slot samples. Include all six recordings in the next installed tests,
with the earlier air transport, weapon, movement, AI and long stock
regressions. Keep missing writer reports and post-cap states separate.
