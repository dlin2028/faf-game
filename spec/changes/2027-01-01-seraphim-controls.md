# T700 · Isolate the Seraphim release controls

[T699](2027-01-01-seraphim-release.md) on sim-130 reproduced all
four native streams through the live cutoff. Compare D+1 and D+3.
The probes have 2,625 and 2,619 unequal observations respectively.
Test the arm, landing and foot paths independently of live sync.

## Inputs

Use [the T692 procedure](2027-01-01-release-controls.md) with
XSL0301 at scale 3d4ccccd. Verify the three unchanged slots 0, 1
and 2 against the screened root, pelvis and torso before composing
the remaining branches. Use local XYZ then WXYZ in model units.
Preserve the sampled single-precision words. Verify the parent,
scale, rest pose, current binding and both control digests before
writing any replacement. Leave all clocks to scfa-re.

| Group | Frames | Duration bits | Action |
| ---: | ---: | --- | --- |
| 424 | 76 | 40200000 | fold |
| 425 | 11 | 3eaaaaab | release |

Apply these variants over an unchanged sim-130 in separate temporary
directories. Start each from its existing action. Keep existing
channels in place. Append new ones by increasing numeric slot.
Retain all unnamed and unrelated channels byte for byte.

1. **Arm** adds 5 and 13 under 2 and 5. Check the construction
   emitter and both beams.
2. **Landing** adds 16 and 17 under 8 and 9. Replace 3, 4, 8 and 9
   in place. Include the arm changes. Confirm both exhaust requests
   and measure any remaining differences on feet 10 and 11.
3. **Full** also replaces 10 and 11 in place. They share parents
   with the exhaust selectors. They are not the exhaust origins.

## Phase tests

Detachment is at script tick 252. At 256 the D+1 build source is
still held on group 424. At 257 the landing requests expose group
425 with time zero while both positions still use the last applied
group 424 key. Check all eight lower slots against both hypotheses.
The D+3 requests at 258 use release key 3, counting from zero.
Neither displayed rate nor callback time alone selects the pose.
Do not adjust the clock to force these samples.

Require the four original recordings in each comparison. Count
muzzle, exhaust, foot, clock and other observations separately.
Require the same order acceptance, construction progress, bank,
states, checks and ordered live entries. Treat an improvement in
observations as such even when the live result is unchanged.
Preserve the earlier installations and all failed attempts.
