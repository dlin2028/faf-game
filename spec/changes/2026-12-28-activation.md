# 28 December 2026 · Strategic launch and experimental activation

Extend sim-76 for FAF 3840. In the T113 field, starting with
a finished building, the four first launches consume one extra
action per faction. Use the [read evidence](../reference/fixtures/T217/access.tsv)
to promote the four previously probed projectile models to loaded.
Their measured counts already match the supplied meshes. Do not
add new projectile files. Use the [clocks](../reference/fixtures/T217/animation-timing.tsv)
for the four newly observed unit actions. Preserve UAB2305's
existing opening and its clock. Preserve every earlier edition.

## Controls

Use the [V2 action inputs](../v2/actions/) for the following
unit and action pairs. The 28 December specification review
checked the launcher branch, active channels and clocks against
the unmodified FAF 3840 simulation. Keep independent surfaces
and unrelated controls. Never key actions or launches by game tick.

| Unit | Slots | Active route | Action | Samples | First launch beat |
| --- | ---: | --- | --- | ---: | ---: |
| UAB2305 | 13 | UAB2305 → B04 at 4 → Turret_Muzzle01 at 12 | Aopen then Alaunchsequence | 501 and 301 | 285 |
| UEB2305 | 6 | UEB2305 → Muzzle at 5 | Aopen | 81 | 35 |
| URB2305 | 8 | URB2305 → Projectile at 7 | Aactivate | 201 | 75 |
| XSB2305 | 11 | xsb2305 → Projectile01 at 10 | Aopen | 101 | 92 |

Keep the lowercase XSB2305 root. All four models retain their
existing slot counts and unaffected lower details. Keep unused slots
attached directly to 0. Resolve the published names exactly, accepting
only an unoccupied placeholder or the existing selector in each
non-root slot.

For each row validate the model and clip, scale, duration, sample
count, signed local rest and complete ordered path. Preserve
binary32 XYZ in model units and WXYZ rotation. Emit every active
key, including constant channels at both endpoints. Reject
other bindings, invalid quaternions, nonfinite values and wrong
counts. All five actions use relative composition. The four
opening, activation and construction controls hold every required
point constant. UAB2305 then moves 4 and 12 during launch while
the construction action remains active. Keep both contributions.
The engine controls time, ammunition, target selection and release.

## Independent presentation

Keep the faction-specific silhouettes and material palette.
Use independent recessed launch wells and moving covers on
the existing panel slots. Anchor any surface driven by the
launch frame at 4 on UAB2305. Leave the projectile and muzzle
selectors free of skin weights. Use only independent motions
on cosmetic controls outside the measured routes.

## Experimental activation

Use the [three positive action reads](../reference/fixtures/T218/access.tsv)
from four experimental construction runs. Use the corresponding
[clocks](../reference/fixtures/T218/animation-timing.tsv). Confirm
each path, display scale, relative mode, signed local bind, active
contributions and inherited controls as above. Do not infer an
action load from a field in a unit declaration. The test uses a real engineer order, accelerated construction
and resource grants. URL0402 and XRL0403 hold at zero during
construction and begin normal playback on completion. UAL0401
sets the action position manually at rate zero. Above 80 percent,
use the cube of 5 times the excess over .8 with binary32 arithmetic,
one script tick after the reported progress.

| Unit | Action | Samples | Consumer |
| --- | --- | ---: | --- |
| URL0402 | Aactivate | 131 | Center beam 35 through 1 and 10, sibling guns 36 and 37, hips 5 and 8 |
| UAL0401 | Aactivate | 132 | Head 5 under 2, muzzle 18 and construction effects on right 24 and left 19 |
| XRL0403 | Awake | 151 | Five-second wake and resulting selectability on retained XRL0404 |
| XSL0401 | No additional input | — | Negative control with a walk load |

Use the existing bind frames on the two generated models.
For XRL0403 keep the retained FAF model. Bind root and hips
1, 4, 7 and 10. Do not bind either gun, 13 or 42.
Verify all 321 states of each recording. The wake case must
catch 49 wrong states despite having no unequal checks.
Do not alter construction speed, beam logic, controller
rates, selection rules or random calls. The alternate UAL0401 action
is already present in the retained FAF package. Its selection
was not exercised here.

## Verification

Rebuild each model and action with both writers. Compare every
active position and endpoint against the screened controls.
Use the uninstrumented control recordings through beat 420 for
UAB2305 and 220 for the others. Compare the 5,334 registrations,
consumed paths, all live states, scheduled checks, views and
ordered entries before and after the change. Include the four
existing T114 recordings, T04 sweep, T03, T07 and combat,
transport and construction cases. These launch tests cover
a single initial missile and target per building.
