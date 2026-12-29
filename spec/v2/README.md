# FAF 3840 simulation contract V2.2

Implement the [compatibility goal](../GOAL.md) on the pinned
[engine and FAF files](../reference/runtime-inputs.tsv).
Keep earlier designs and measurement procedures for their
editions. Use the [evidence index](evidence.md) for coverage,
provenance, divergences and missing observations.

## Units

Look up each registered ID in the [unit index](data/unit-index.tsv).
Resolve inheritance, upgrades, presets, generated factories, spawn
paths, model swaps, layer, display scale and level of detail at the
point of use. Share a model across variants only when that lookup
agrees. Keep the retained definitions for orders, AI, combat, path
costs, collision, selection, placement, slopes and depth. Measure
shape, center, extents, masks and footprint separately from visual
bounds. Include a surface or weight only where a reader uses it.
Design the rest of the artwork independently.

## Controls

Match [declarations](../inventory/attachments.jsonl) to the
[reference slots](../inventory/attachment-reference.tsv) by
model and case-sensitive selector. Keep missing names missing.
Check numeric uses and every ancestor in the [control paths](data/control-paths.tsv).
Use the parent-local [rest measurements](data/local-controls.tsv)
in world units. Read the seven binary32 words in XYZ, WXYZ
order. A model writer needs unscaled local translations. Accept
a conversion only when multiplying by the binary32 scale returns
the same three words. Preserve signed zero. Apply scale exactly
once. Keep aim, pitch, yaw, rack, recoil, exit and target distinct.

Use the [attachment inventory](attachments/README.md) for all
named, numeric, conditional and special lookups. Compare scale and
parent order to the active model. Measure the event pose, including
held roots and changes of parent during boarding. Keep the
[weapon comparison](weapons.mjs) as a separate firing check.

## Weapon queries

For every registered weapon, resolve its model and scale at use.
Keep weapon, rack and muzzle order, including repeated selectors.
Join each named selector to its exact case-sensitive binding.
Record numeric, special, missing and unresolved cases separately.
Compare each parent and scaled XYZ and WXYZ up to the root.
Group differences by shared control path. Keep the previous
edition's results for comparison.

Track actual projectile creation and beam queries separately
from declarations and file loads. Check target selection, aim,
masks, fractional motion, recoil order and the resulting birth
position, direction and velocity. Start with paths seen in
matches without an exact firing check. A structural difference
alone does not establish a firing failure. Confirm the effect
before changing a model. Repeat affected firings and ordinary
replays including T03 and T07. Track unobserved behavior and
reproduced failures separately in the [evidence index](evidence.md).

The [installed audit](weapons.mjs) also joins the screened
launch and beam impact tables by ordered declaration, case
and resolved slot. For T224 require a unique unit and selector
match. For beam impacts require a single matching weapon at
the measured slot. A repeated call counts once toward selector
coverage and once per event toward sample counts. Keep T223's
historical signatures and group export unchanged. Report a
missing or ambiguous measured selector as an error. Do not
treat an equal path as evidence that a controller fired.

## Actions

Link [actions](data/declared-actions.tsv) to [affected controls](data/action-paths.tsv)
by unit and field. Use the resolved action's duration, channel
binding, start and end behavior, speed, signed travel, transition,
mask, priority, weight and composition mode. Keep absent channels
distinct from held ones. Track cancellation and wait completion.

Record the prior local pose, each controller contribution in order,
the parent composite and the final world XYZ and WXYZ at the
consumer. Use the [measurement procedure](../changes/2026-12-28-simulation-attachments.md).
Convert a Lua body quaternion from XYZW to WXYZ. A direction
vector omits roll. Represent reusable changes by phase and their
controller inputs. Never key behavior by a replay tick. Check
fractional travel, reverse, wrap and environmental constraints.
Include random draws and effect branches in observed order when
they affect the simulation, including [sinking](../changes/2026-12-28-waterline.md).
Observe construction, wake and [launch](../changes/2026-12-28-activation.md)
through the first permitted order, shot and return to rest.
Test [upgrades under fire](../changes/2026-12-28-structure-upgrades.md)
through interruption, completion and target transfer.

When group damage creates props, use the [registration pose](../changes/2026-12-28-tree-creation.md)
for the callback. Apply child-root alignment afterward. Leave the
independent standing plants on their original procedural spacing.
Apply the [remaining group rules](../changes/2026-12-28-tree-families.md)
when verifying the full child register.

At [water impact](../changes/2026-12-28-aircraft-impacts.md)
preserve the root orientation and every selectable numeric
effect point. A depth test can change the next random draw.
During [boarding and construction](../changes/2026-12-28-engineer-attachments.md)
check the seat, passenger, active root and tool separately.
Preserve constant bindings on paused actions.

## Maps

Resolve revision, dimensions, elevation and surface grids, water,
terrain cost and passability, markers and paths, resources, spawns,
props, wrecks, reclaim and collision before orders. Apply each
[army offset](data/no-rush.tsv) to its own start, with Y on world Z.
Preserve [playable area changes](data/playable-areas.tsv) in script
order. Compare placement, terrain, routes, vision, projectile
clearance and reclaim on both sides of a boundary or trigger.
Keep the substitute maps independently identified.

## Dependencies

Record virtual name and case, caller, operation, winner, mount
priority, stage, result, fallback, assigned ID and ordinal. Separate
enumeration, presence checks, loads, misses and untested paths.
A declaration or [extra header](data/extra-clip-headers.tsv) alone
does not establish a read. Admit a resource only after confirming
its consumer. Use the retained version when it wins.

## Verification

Pin executable and input identities, platform, settings and types,
defaults, map, mods, seat layout, teams, diplomacy, focus and seeds.
Key observations by run, tick, stage, sequence, entity lifetime,
consumer and field. Start at initialization. Keep repeated writes,
queue and dispatch order, targets, cancellations and callbacks.
Distinguish script ticks, completed states and delivered reports.

Keep each state digest and ordered changes, including motion,
contacts, layer, turning, braking, navigation, controllers, intel,
visibility, firing and damage, ownership, build and economy, AI,
transport, upgrades, destruction, terrain changes and outcomes.
Record the first unequal field and stage. Count missing and extra
states, checks and events. Require the terminal tick and every
army result. Compare observers with ordinary playbacks, then
remove the observers and repeat the same commands.

Use separate headings, locations, speeds and action combinations
for independent tests. Repeat T114, T04, T03 and T07, all affected
combat and transport cases and the independent installation.
Report exact, divergent, untested and blocked cases separately.
Verify both ordinary lobby roles and untouched replay exchange
with unmodified peers before claiming cross-play or parity.
