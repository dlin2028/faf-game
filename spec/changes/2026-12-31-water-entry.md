# T626. Torpedo launches as URS0201 enters water

Use the T113 beach and seed 9821 to check the automatic transition from land
into water. Move forward from land towards an enemy naval factory in the
bow arc. Preserve real targeting, layer transitions, cooldowns, random draws,
damage and ranged attacks. Compare an ordinary recording with an observed
one through script limit 252. Require matching state, check, view, entry and
common marker streams through that limit. Count later output separately.

Read the body, clock, launch argument, target and observed points at and
around the transition. Compare the paths from 0 through 11 to 30 and through
9 to 29, including world XYZ and forward, and compare actual projectile
birth XYZ, WXYZ and velocity. Convert Lua quaternion fields from XYZW.
Distinguish script observations, displayed rate and signed travel, controller
time, last applied pose and completed state. Retain a post-transition control.

T431 measured group 273 when testing the cannon. For this question, use only
the screened parent contributions on 11 and 9 and only after confirming a
launch discrepancy. Test each path alone, then both together, with the same
recordings. Keep the initial measurement even if ordinary playback agrees.
The experiment does not determine other weapon or walk behavior.
