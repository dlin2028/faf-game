# Construction, firing and sinking tests

Extend the [paired test contract](2026-12-29-differential-tests.md).
Use the reviewed [T312 orders](../../tools/differential/ARMS.md) and
[T315 orders](../../tools/differential/SINK.md) on the flat Actor Lab
field at seed 9821. Generate one family per work root with `plan --family
arms` or `plan --family sink`. Keep all sixteen default jobs unchanged.
Reject unknown families, mixed variant selection and mismatched jobs.
Use the six reviewed script digests to check independent regeneration.

## Reference observations

Read records in script order, including ties within an integer tick.
Compare original numeric spellings, world XYZ in map units, unit and
projectile rotations in WXYZ, velocity components as returned, forward
vectors, clock seconds, rate and duration. A missing clock uses three
dashes. Do not infer full point rotations or local controller poses.

* T312 must show construction in progress at 25 and complete at 70,
  then a new target with lower health by 147. Validate one sample at
  every tick 5 through 148 and seven extra launch poses at 85 through
  145 in steps of ten. Follow the ordered arm routes in ARMS. Require
  weapon 1 and Arm_Left_Muzzle with each birth at the preceding slot 19
  XYZ. A slot sample during construction does not prove a launch.
* T315 must show loaded travel and a crash over water at 250, or the
  ship in water killed at 10. Preserve attachment, detachment, removal
  and still-present markers. The reviewed passenger remained at 429.
  The ship was removed at 228. Require serial numeric reads, each
  immediately followed by a timed body pose and its root-to-slot chain
  in parent order. Verify the final XYZ against the returned read.
  The passenger and ship have 5 and 219 reads, 50 and 16 random helper
  returns and four offsets each. Keep the helper, arguments, result
  and ordinal. Only associate an integer choice with an immediately
  following read at the same tick and slot. These global helper calls
  cannot establish a complete random stream or an actor for each draw.
  Distinguish a sinking projectile, watcher and wreck callback. Record
  stage entry separately from any later effect or completion.

For the four waterline samples in each T315 probe, join an immediately
preceding integer selection to a numeric read of the same slot and a
same-tick offset for that serial and draw. Preserve the measured Y and
surface Y from the ship spawn or carrier kill. Report surface minus
sample in map units as derived depth. Negative denotes above water,
zero and positive denote submerged. Compare those classifications only
for matching tick, draw, serial and slot. Leave unmatched samples open.
The classification does not prove which native effect ran. The measured
terrain height omits the effective floor offset, so the bottom contact
decision is unobserved. Keep clocks and coordinates as measured strings.

## Checks

Reject incomplete or malformed reference evidence. Compare the candidate
in order so changed values, missing observations and timing changes
remain visible. Report the first unequal row and component with script
tick, owner, inputs and numeric slot where known. Count real reads
separately from diagnostic parent samples. For each provider compare
ordinary and diagnostic live streams plus every shared marker in order,
removing only that family's probe markers. Require the ordinary result
before attributing a live failure to the provider.

Check changed serials, missing parents, swapped callbacks, changed helper
results and birth components. In a disposable candidate copy raise only
UAL0301 slot 19 local Y by 0.125. Compare to the same unmodified control,
recording the first sampled slot difference and first birth difference
separately from native behavior. A failed control or unloaded copy leaves
sensitivity open. Keep the T305 leg control and earlier results.
