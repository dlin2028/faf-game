# URS0201 waterline and sinking effects

The [shoal trial](2026-12-28-ground-batteries.md) on sim-70 agrees
with all 421 published states and views, including all 4,819 entries.
Three native reports differ. Keep the gameplay variables, RNG calls,
weapon behavior and controllers unchanged. Use the [pinned engine](../reference/dependencies.md).

## Random draws

The specification review on 28 December observed the original ship
under the same two unmodified playbacks, using a separate instrumented
copy of the test field to observe numeric selectors and Boolean results
only. The instrument preserves the values it observes. Check the sampled
run against ordinary output, including published state, checks, views,
entry order, blueprint registry and positive model and action reads.

Each sinking effect selects an integer from 0 to 44 inclusive. The
current world Y at that control must be strictly above the surface
to select the flash. The flash spends two uniform draws after the
shared draws. The submerged effect spends one lifetime draw instead.
Equality counts as submerged. In order, the choices were 18 above,
12 submerged, 39 above, 5 above. Use these facts as tests only.

The final salvo can continue after losing the target. Each attempt
consumes three normal samples for rotation before the target check.
A torpedo discarded before publication need never appear in a view.
The engine's native check includes the 624 random state words and
the presence and value of any saved normal. It omits the extraction
index. A one-draw shift in the sinking effects can remain invisible
until the next pair of normals leaves a saved value.

Repeat at checksum period one on both sides as a separate diagnostic.
Avoid comparing those results with embedded 50-beat reports. The
native checks differ on 285–290, 297–302 and 309–420. Across 192
diagnostic records from 129 to 320 the only discrepancy is the
fingerprint of the saved normal, on all 24 affected beats.
The fingerprints of the main random words, presence flag, economies,
dirty IDs, identities, health and full dirty records agree.

## Support controls

The [stationary table](../inventory/amphibious.json) uses slot,
parent, case-sensitive name, local XYZ in model units and local
WXYZ. Use [the shared composition](2026-12-27-attachment-frames.md)
and display scale .485 once. The specification review used the
URS0201 model in units.scd and the FAF 3840 unit definition.
The selected sinking action has 1,303 frames and a duration
of 21.700000762939453 seconds. All twelve leg pivots stay within
.00001 of their bind components locally across the action.
Their parent moves. Do not treat them as fixed world points.

At rest, the six first links lie .114237 world units below water.
The six knees lie .121477 above, including slot 18. Sim-70 places
the first links .1134 above and the knees .0882 below. Restore
each local link and the six exhausts at their tips. Keep both
front wakes at or slightly below the surface. Inherit the rear
wake directly from the stern at 7. Apply no additional subtraction
to this local offset. At water height 12, verify the upright rest
classification using binary32 rounding. Require the firing paths,
parents, 45 slots and the separate [water death test](2026-12-27-sinking.md)
to remain intact.

Isolate the effect of static corrections first. Compare the ordinary
and diagnostic checks after the change. Verify the existing model
and clip writers, independent hull, and amphibious transition before
release. A complete match in shoal does not validate every ship,
sinking sequence or water height.

## Independent amphibious transition

Keep the existing [71-frame clock](../reference/animation-timing.tsv)
at seven seconds. The earlier independent deployment used upright
bind axes and placed an unconnected folded foot outside the hull.
Bind the rods and outboard skids to the new supports. Align the rods
between each pair of measured pivots in the folded pose. Place the
skid at the lower pivot and extend it away from the centerline. Keep
each joint's local translation fixed throughout the opening.

Use the existing .32 hull-height lift. For positive X linkages swing
the first segment −.39 radians around the hull Z axis. Reverse the
sign across the keel. Compute the knee height after elevation and
rotation. The second segment keeps its depth offset. Find the
outward angle from downward vertical whose cosine equals the knee
height divided by the segment's projected XY length. Subtract the
initial angle and mirror for negative X. Reject unreachable ground.
Rotate each foot back to its original world orientation. Walk the
parent chain from the root. Convert desired hull-space turns to
local rotations before the two independent writers encode them.
Use cubic smoothstep over the duration. Check the endpoints and
the full trajectory, including intermediate poses. Require six
distinct supports, constant link lengths, level pads within .00001
model units of the plane at full extension and identical writer
output. Keep the earlier sinking motion. No new file is required.

## Rechecking earlier installations

For repeated installation checks, a private catalog may retain a
completed edition only after authenticating every input, ledger and
manifest. Bind it to the complete chain of input paths and SHA-256
pins. On every use reopen each file under the ordinary path checks,
normalize line endings and verify its contents. Any missing or changed
input still fails. Give callers fresh, independently mutable results.
Test missing ancestors, same-length changes and edits to previously
returned values. Preserve every manifest byte.
