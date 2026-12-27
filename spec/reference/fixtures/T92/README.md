# T92 · Which map inputs change initialization?

Use the [procedure](run.md) to test independent sim-32 data with FAF 3840.
The [native results](findings.md) include two failed predictions and
one [held comparison](transfer.md).

## Evidence and question

[T02](../../../reference/experiments.md) found five startup checks
with the same registry. [Atlas](../../../UPDATES.md) differed on
all 54 initial states, yet on only six initial checks. Neither comparison
isolated a map input. [T27](../../../reference/fixtures/T27/beam/measurements.md)
varied ground and marker heights together. The
[scenario contract](../../../reference/scenario.md) says
`SetArmyStart` takes x and z. It does not establish whether other startup
code uses marker y.

The working hypothesis is that nearby ground and horizontal spawn position
determine the initial commander state. Alternatives include marker height,
an independent response to terrain away from either start, or changes only
after the AI acts. A map-wide byte comparison would also respond to a
preview change. Distinguish these separately for state, view and check.
Equal observations cannot establish that a field was never read.

## Freeze the inputs

Use the project-authored [duel](../../../reference/scenario-duel.json)
for its two starts, 12 mass and two hydrocarbon sites, full 256-cell square
and no-rush radius 36. Ignore its launch object. Use one new test identifier
and the same virtual prefix `/maps/t92_probe.v0001/t92_probe` in all arms.
Each physical mount contains exactly the scenario, script, save and terrain.
Use the FFA order ARMY_1 then ARMY_2, empty starting groups and the
ordinary `InitializeArmies` callback. No hints, props, orders or observer code.
Use the T02 roster, 33 typed defaults, empty observers and mods, seed 9821.
The [run procedure](run.md) fixes presentation and the comparison interval.

Use the [format 60](../../../reference/map-contract.md)
headless recipe in `reference/fixtures/T06/build-inputs.mjs`, including
its zero appearance fields. Use empty preview name and tags. Insert a
256-square A8R8G8B8 DDS, one level, with every pixel BGRA 32,64,96,255.
Use 257 by 257 unsigned vertex words in increasing z then x, scale 1/128,
ground 16, terrain type 1, ocean disabled, stored surface 15, deep 8,
abyss 5. A disabled plane can retain these values under the
[water rules](../../../reference/terrain.md).

Each depression uses integer vertices and distance
`d = max(abs(x-cx),abs(z-cz))`. Put 1792 at d up to 3,
1856, 1920, 1984 at 4, 5, 6 respectively, and 2048 elsewhere.
It is a flat pad at 14 with a ramp to 16. The two centers below give
identical distributions of height and slope. No deposit moves with them.
G and Y deliberately mismatch the authored start height and the ground.
Keep those diagnostic inputs outside every playable package.

## Predictions and sequence

Run once per arm in order, with an independent fresh repeat on the first
surprise. Compare to B unless specified. The primary endpoint is the first
state at beat 0. Also compare the first army's ordered view entries and the
scheduled checks separately. An exact match below means the entire live
prefix of the respective stream. Check zero is predicted equal in all arms
as a separate, falsifiable prediction based on T02. Check 50 has no positive
prediction except where a full match is specified.

| Arm | Only change | Prediction and competing outcome |
| --- | --- | --- |
| B, T | Baseline, then a byte-identical twin in another directory | Exact match in every live stream. A difference prevents attribution. |
| P | First preview pixel blue 32 to 33 | Cosmetic negative. Exact match. A change challenges content isolation or a cosmetic assumption. |
| X | ARMY_1 x 48 to 52, same y and z | Sensitivity control. Different initial state and first-army creation or update at beat 0. If absent, investigate placement and visibility before interpreting null effects. |
| D | Depression at (128,32) | Exact match. A difference at 0 implicates remote ground or derived state. A later change permits an AI or path effect. Its location is away from starts, deposits and their direct crossing. |
| G | Same depression at (48,128) instead of D | Changed initial state and first-army creation or update at 0. D matching and G changing favors a local effect over the global height distribution. |
| Y | ARMY_1 marker y 16 to 14, flat ground | Exact match if only x and z matter. |
| GY | G with Y | Match G if terrain governs, match Y if marker governs. If distinct from both, reject either single-input account. Equality with both is inconclusive when all match B. |
| W | Enable ocean over flat ground | Exact match if actual submersion matters. A change despite no flooded vertex implicates the water flag or derived global behavior. |
| DW | D with W | All starts dry, pad submerged. Predict exact match to B. A change unique to DW implicates the combination. Compare DW to D and W, and both to B. |
| R | Only Mass 00 x 38.5 to 42.5 | Predict unchanged initial commander and state. A changed state at 0 suggests immediate resource-related publication. A later change permits resource selection. No effect through the cap leaves later use open. |
| XDW | Reserved X with DW | Predict exact match to X if the distant flooded patch was inert. Freeze that prediction before the first measurement. A difference falsifies transfer to a moved spawn. |

For G, Y and GY report the equality partition at beat 0 first. Apply the
same test independently to subsequent beats. In particular, GY=G alone
does not establish terrain control without G differing and Y matching B.
For W, D and DW, a different digest is categorical. Never subtract digests.
The off-path assumption concerns the initial layout. It makes no assertion
about AI routing.

## Stop and falsify

Stop on an invalid comparison, failed control, new fault or unexplained
input. Preserve the first changed row on both sides of each stream,
all retries, and the last qualifying control. Recheck the responsible
pair from fresh attempts before attributing any unexpected result. Finish
the relevant two-factor comparison only after qualifying its controls.
If the remote hypothesis fails, hold XDW and write a revised prediction
before any new test. Stop generalization at the first held-out miss.

For independent falsification, have a second reader recompute the
beat-by-beat partitions from the retained raw rows. To challenge a terrain
explanation on new data, preregister a raised pad under the other seat
with unchanged and matching marker y. Observe that army separately at
the same focus. Do not infer a unit identity from an ID prefix alone.
No comparison here identifies original layouts, isolates hidden AI state,
establishes standalone compatibility or tests an ordinary peer or service.
