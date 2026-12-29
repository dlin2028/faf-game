# Aircraft water impacts

Use [T246](../reference/fixtures/T246/method.md) and the pinned
FAF 3840 simulation. The first water impact on the shared
aircraft death path schedules sinking effects and a physical
sinking object. Preserve the implementation already in the
runtime. Some destruction paths skip impact. Do not create
a second effect or change their schedules.

## Physical attachment

The sinking object starts at numeric slot 0. Rotate the
parent-local orientation into the body frame even when the
local translation is zero. The creation sample can differ
from the body's WXYZ. A later warp uses the body's current
position and orientation and attaches the victim's root to
the sinking object. Preserve the local axes through this
operation. Compare script reads before attachment, immediately
after and after one advance. Compare published states and
radar contacts separately from these samples.

[T249](../reference/fixtures/T249/method.md) isolates this
transition. The one-control XSA0101 has no translation and
its local W and X are binary32 3f7fffff and 33800000.
The tilt is small enough to affect the contact orientation
without changing the sampled Y. The first different entry
on sim-85 is the single radar contact at completed beat 3493.

## Water effects

For each effect choose a numeric control between zero and the
model's final slot, inclusive. The control need not be a named
emitter. Compose its position from its parents using the
[current body](../v2/README.md), model scale and signed
binary32 inputs in [impact controls](../v2/impacts.tsv).
These values are for the measured detail-zero models with no
active animation in the observations. Keep the existing weapon
paths. Build independent surfaces and compute bind transforms
as for the other linked models.

Measure depth as surface Y at the selected point minus point Y.
Use the strict comparisons in the existing runtime.

| Depth | Selection | Other effect |
| --- | --- | --- |
| Below zero | Impact above water | Surface |
| Zero through less than one | Lifetime draw, inclusive 50 to 200 | Surface |
| Exactly one | Lifetime draw | Neither surface nor deep |
| Greater than one | Lifetime draw | Deep |

The random sequence depends on the branch. Use the original
draw order. Keep a direct anchor read separate from an effect
read followed by a random offset. Surface equality counts as
submerged. Hold action, random state, terrain and motion inputs
fixed when isolating a correction. Never adjust the random
stream in the provider.

[T248](../reference/fixtures/T248/method.md) isolates the
first Kestrel Reach difference. URA0101 slot 2 is Exhaust.
On script tick 3570 it reads Y 17.379114151000977 with
the measured controls. Sim-85 reads 17.53669548034668.
Surface Y is 17.5. A root-only change does not correct the
choice. Later deaths query UEA0101, UAA0101 and UEA0103.
Another recording exercises XSA0102 and URA0102 as well.

## Verification

Use the four scout models and the loaded fighter and bomber
models recorded under T248. Include the XSA0103 exhaust pair
on A09. Its eight samples cover all four numeric slots. Verify every control's numeric
index, case-sensitive binding, parent, signed XYZ and WXYZ.
Reject incomplete paths, unexpected scale and any collision
with an established muzzle. Require the two independent
writers to agree. Compare deployment-free control samples,
the measured water thresholds and the pose at creation.
Repeat T246 without observers. Require the two isolated first
differences to move later and previously matching games to
remain exact. Retain each later discrepancy and any missing
end. Repeat T03, T07, T114, AI, combat and transport tests.
Earlier editions retain their own model and replay identities.
