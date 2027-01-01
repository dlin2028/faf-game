# T646 · Trigger more XEL0306 damage attachments through ordinary hits

Use the [T644](2027-01-01-mobile-launcher.md) reference and sim-126
controls. In T644 a downward health transition without a fixed effect
location drew an integer from 1 through 2 for the variant, then from
1 through 14 for the slot plus one. Emitters in one group reused that
slot. Do not seed, consume, replace or discard simulation draws inside
the script. Choose additional cases from the uncovered time windows.
Keep the same flat field, initialization and scenario seed 9821.

At 5 create twenty independent sets, in increasing lane order. For lane
i from 0 to 19 use X = 18 + 11i. Create a held XEL0306 at X,16,64, its
held UEB1301 target at X,16,112 and a friendly held UEL0105 spotter at
X−6,16,106. Keep the identity quaternion and land layer. At 8 activate
each launcher and issue an ordinary attack against its own target in
lane order. Leave target reacquisition and native projectile behavior
to the engine. Keep both commanders held.

Use separate ordinary and observed arms for two damage schedules.
Apply normal hits of 510, 425 and 425 from army two's commander in
lane order. For opening use 15, 20 and 23 to include the brief slot 8
position change at 20. For reload use 60, 65 and 83 to sample 1 and 7,
then 2, then 1 and 6 while 5 may also be moving. This chooses possible
read times. Report the actual selected slots.

Record before and after health, placement, orders and final health, end
at script tick 99, cap 100. In the probe use T622's random, damage,
parent and position observations. Record both weapon controller clocks
at each actual effect, then compare the selected slot's complete chain
of XYZ and forward vectors. Verify each birth position, WXYZ and
velocity. Keep a group, an emitter and a sampled parent distinct.
Validate ordered draws, HP transitions, full emission paths, target
and projectile identity, unmodified commands and all paired replay
checks as in T644. Reject missing or repeated launches, malformed
groups and incomplete sampling. Do not extrapolate coverage to an
unobserved slot, frame or heading. Compare the diagnostic interventions
from T645 before changing the release provider.
