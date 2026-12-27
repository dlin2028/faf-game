# T84 · Create the owner facing east

All four [Warp observers](perpendicular.md) reported a heading
change between 5 and 8. Retain those failures and exclude them
from spatial analysis. The existing [idle qualification](idle-protocol.md)
still applies. Use the same perpendicular position and heading,
but set the heading when creating the unit. Never infer a stable
heading from the request itself.

For each original field, let its original placement function run and
advance its ordinary land or water index. Immediately before the
spawn report, if the unit key exactly matches UAL0401 on final2 or
URL0402 on final3, replace X and Z with 112. In that call to
CreateUnitHPR only, use the returned surface height and set the
seventh argument to π/2, the heading in radians. Use the decimal
literal 1.5707963267948966. Keep the sixth and eighth arguments at
zero. This ordering follows the scfa-re public implementation in
`src/moho/unit/core/UnitLuaFunctions.cpp` and
`src/moho/math/QuaternionMath.cpp`. No Warp is used. Leave the
move loop, observer, order targets relative to the actor, all
other spawns and all reader inputs unchanged.

Run R and the same single substitution on both fields. Take a new
plain and observed reader for each. Require the intended creation
marker exactly once, all original roster positions except the one
relocation, identical reader files between the two script roles and
the same public identity and idle checks as before. Verify actual
perpendicular orientation and land height only after successful
qualification. Report any qualification failure. Keep the earlier
Warp results separate from these eight new results. Continue to
withhold raw values and leave the [reserve site](perpendicular.md)
untested until a proposal is frozen.
