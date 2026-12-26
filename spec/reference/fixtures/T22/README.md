# T22 · Construction onset for UAL0001

[T20](../T20/substitutions.md) isolated 11 pairs of unit creation and
projectile events to the UAL0001 provider. A single constant delay cannot
fix them because the candidate sometimes starts early and sometimes late.
Determine the dependence on builder position, facing and command target
on the project's own terrain, without measuring model geometry.

## Scenes

Use a separate version of the T11 synthetic two-human scene on Relay
Plain. Use the same seed, flat construction height, scheduled cadence
and controlled players. Choose UAL0001 for the first player and a
stationary noncombatant opponent outside range for player two. Ensure
that creation, command and warp positions refer only to the synthetic
scene. Probe a commander-built structure actually supported by T06,
starting with the land factory. Let the engine validate the order.

Freeze a list of test placements, headings and actions before the first
comparison. Include a no-order control, near and far placements, front,
side, rear and oblique targets. Keep targets clear of existing resource
pads. Reserve additional distances and headings for independent tests.
Focus first on stationary construction. Keep a movement-dependent case
separate. Test a second build target when needed to distinguish timing
of arm alignment from footprint acceptance.

## Observe

Use the public Lua order function or matched issued orders with no
model substitution except the generated UAL0001. Compare live reference,
fresh reference replay and the isolated generated model through the
first build, then for at least ten active construction beats. Compare
the full sim-6 provider separately on representative inputs. Verify
registration, map and model operations, source identity and reproducible
output under observation. Never inspect original source, scripts, motion,
poses, bones, geometric data, camera frames or map placements.

Record selected input, commanded and accepted positions, movement of
the builder as a unit, arm-independent order timing, resource withdrawal
and target creation, first projectile and normal public progress or health.
Use first differences of state, checks, relevant entity entries and view
packets. Verify all observer runs against the unobserved runs using
the same provider and recording. If the engine emits public projectiles,
their world positions and directions may be recorded as in T13. No
control, bone, muzzle or pose getter. Do not assert that the projectile
is a construction beam without a distinct public observation showing it.

Reject maps with a failed placement or missing intended unit from the
set of positive trials. Retain the failure separately. The independent
implementation may then design its own controls and verify its prediction
on held-out inputs, the T20 timing cases and previously agreeing starts.
No time adjustment, conditional replay behavior or mutation of the
reference provider is permitted.
