# T312 | UAL0301 construction followed by aimed fire

T113 flat terrain at seed 9821, cap 150. One ordinary job and one
diagnostic job receive identical orders. Consult T306 build-options.tsv
for UAL0301 to UAB1101, weapons.tsv for direct fire radius 1 to 30,
and the UAL0301 attachment declaration for the two arm roles. This
covers sensitivity that leg-only walking probes cannot expose.

Place UAL0301 at (100,16,96) and supplemental power URB1201 at
(56,16,88) on army 1 at 5. Issue UAB1101 construction at (104,16,96)
at 10. At 75 introduce a stationary enemy XEL0305 at (114,16,112).
Leave the choice of target to the arm. Log the orders, a construction
census at 25 and 70 and target health before the cap. End at 149.

The diagnostic path records the actor pose and world XYZ and forward
directions of both arm chains. The right build path is 0,3,6,11,13,18
and the left weapon path is 0,3,7,12,14,19. Capture focus, project
progress, launcher index and selector, body XYZ and WXYZ, shot XYZ,
WXYZ and initial velocity. Confirm launch selector Arm_Left_Muzzle and
compare its actual sampled XYZ to the projectile created immediately
afterward. Preserve the native command and hook return values. Check
ordinary and diagnostic states, checks, views and ordered entries.
An observation of slot 19 while constructing measures the carried arm.
The active build point is slot 18. No inference of slot roll from
direction alone.
