# Separate the four disabled XES0307 weapon endpoints

At beat 5 [four of seven differing objects](../reference/fixtures/T76/identity-objects.tsv)
on final1 belong to one ship. Substituting its model alone isolated
all 224 live entries. The [independent ship](../reference/fixtures/T83/models.tsv)
still makes both members of each pair coincide and points the
back pair forward. The [gameplay readings](../reference/fixtures/T83/flight-observations.tsv)
separate them by roughly 0.205 and 0.207 world units and turn the
back pair aft. Correct these mechanical errors in an opt-in
provider. Treat agreement in public fields and equality in native
updates as separate tests.

## Independent design

Start from the sim-34 level-zero ship, identical to S31. Leave all
commands, controls 0–7, names, weights, indices, surfaces, other
models, lower detail and clips intact. Keep the firing controls
under the existing traversing barrels at 4 and 6. Give terminals
14, 15, 17 and 18 their own movable reference points using slots
8, 9, 10 and 16 respectively. Verify all eight are unweighted and
the four reference points have no existing consumers. Never replace a traversing control with
a fixed world direction. Use no other asset or engine change.

Use only the existing [T83](../reference/fixtures/T83/README.md)
gameplay readings, our model, its scale 0.085 and the
[T82](../reference/fixtures/T82/frame.mjs) forward calculation.
Keep the tick 5 origin transient separate. Use fixed, near and
east at ticks 8, 43 and 50 as design constraints. Reserve west
for checking the chosen design. Positions are world XYZ. Directions
are signed WXYZ, with both zeros equal. All comparisons are at
binary32 precision. Reproduce S31 first with P, the S31 fixed
tick 8 front direction, on both barrel slots. Do not write P
into the model.

For each pair choose one common correction rotation on the two
reference points, followed by a common terminal rotation.
Allow small yaw and roll as well as the pitch tried in
[T123](../reference/fixtures/T123/findings.md). Design each pair
independently. Start from the fixed-heading unit direction. Apply
the inverse composed pivot direction on the left to initialize
the terminal. Adjust rounded local components to minimize unequal
signed direction components across the design set. Favor lower
maximum component error at ties. Retain only finite local rotations
with squared length within 0.0001 of one. For each member choose
a local split of the displacement between reference point and
terminal. At the fixed heading, subtract the new reference point's
world location from the desired location. Rotate that difference
by the inverse unit parent direction and divide by scale. Round each
component to binary32. Adjust the split and rounding for agreement
across headings. Require correct lateral order and separation, aft
direction and smaller maximum position and direction errors than
S31 per pair. Record the chosen numbers and independent reconstruction
steps before accepting a release. No field, heading, beat, hash,
seed or recording may select a calibration at runtime. Do not use
opaque check or entry values to choose parameters.

In the model frame compose each rounded local displacement and
rotation with its neutral parent, starting at 4 or 6. Apply the
unit parent rotation to the displacement before addition. Compose
parent times local for WXYZ. Use binary64 for rest calculations
and the [full inverse bind](2026-12-26-full-frame.md). Only the
eight local records, their parent links and corresponding inverse
binds can change. Keep earlier editions reproducible.

## Check the actual change

Freeze the chosen candidate, verify the unused heading once and
repeat the [T114](../reference/fixtures/T114/method.md) ordinary
benchmark against the same four recordings and comparison files.
Use a private upper mount for this single original mesh until
promotion. Verify the selected provider, recording, installation,
tools and all other inputs. Recheck repeated runs, comparing
states, checks, registrations, view packets, ordered updates,
report positions and outcomes. Keep the live window through 60,
common later rows and unmatched tails separate. Preserve shortened
or extended delivery. Retain every prior match. Report the change
from 1,130 differing live entries and one matching field. Confirm
a direct effect on the intended entries and its disappearance on
return to the original build.

Reject any changed selector, new read outside the replacement, unexplained
warning, change on another actor or loss of an existing live match.
Keep the candidate isolated if no live entry recovers. Before any
promotion also require an independent placement and active weapon
regressions. No progress on the live benchmark follows solely from
a closer position, orientation, successful process or file test.
