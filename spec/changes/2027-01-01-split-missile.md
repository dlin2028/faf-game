# T661 · Split tactical missiles under two defenses

Use [T659](2027-01-01-tactical-flare.md) on the same pinned Syrtis
field, seed, starting conditions, commands, strike point, hold policy
and cap. Substitute URB2108 for the launcher. Test it against the
undefended UEB1301 and add either URB4201 or XSB4201 at the defense
site. Generate ordinary and observed recordings independently for
each arm. Order one round at 12 and a ground attack at 340. Give no
prebuilt ammunition. Expect 2,400 work at rate 80 with 250 mass and
3,600 energy. Measure actual availability, consumption and discharge.
Keep unsuccessful attempts separate.

## Measurement points

Use the [screened model paths](../v2/weapons/models.tsv) and
[controls](../v2/weapons/controls.tsv) from the pinned FAF 3840 read-only
review. Keep controller and body readings separate. Use the order in
each row and include the root. Collect world XYZ and positive-Z
direction of each slot. Preserve full WXYZ on the body, beam and
projectiles by reordering Lua XYZW. Do not derive roll from direction.
Sample after placement, from 339 through 558, and during the callbacks.
Inspect the live target separately from the eventual impact recipient.

| Actor | Path | Functional observation |
| --- | --- | --- |
| URB2108 | 0 with direct children 12,11,10,9 | CruiseMissile outlets 01–04 in order. Observe actual selector and projectile. No aim, recoil or opening clock. |
| URB4201 | 0,1,3 | Turret01. Heading on 1, pitch and beam socket on 3. Read the first beam at creation, both endpoints, enabled status and start or end requests on both sides of the call. At beam impact record kind, target, pose and enabled state before effects. Preserve the preceding poll. |
| XSB4201 | 0,1,2,4 | AntiMissile. Heading on 1 and pitch on 2 followed by the slider. Record presence, live return speed, launch direction and impact. |

Both defenses use aim precedence 10, heading about positive Y and pitch
about negative X. XSB4201 has a slider at 11 with target local Z −1
model unit after launch at scale 0.05000000074505806. One tick later
it should return toward zero at 1.25 times the stroke divided by the
live firing period in seconds. Test the actual motion before applying
any correction. Keep earlier [T233](../reference/fixtures/T233/method.md)
timings separate. Both defenses can target tactical missiles at range
2–31 and deal one damage per hit, with 18 ticks between shots. Multiple
hits are possible. Preserve repeated requests, misses and empty returns.

## Damage and descendants

URB2108 has a one-HP projectile with 6,000 ground damage in radius 2.
On lethal damage the parent can be intercepted and can create three
one-HP missiles of 833 damage in radius 1.3. Record the parent and child
identities at creation, ordered damage, kill, interception and split
notifications, child order, conversion to a live aimed missile, every
flight and impact, and the first observed disappearance. Observe
child creation return before target setup and again after the split
call. A read-only review and the first beam capture show that the kill
debris branch selects a debris type with a random draw, then uses the
same child creator before the split begins. Preserve the 0 HP return,
its ordinal and the later snapshot. Count only the three 1 HP launches
inside the split interval as active missiles. The assigned snapshot
observes all tracked objects. Its name alone does not prove assignment.
Keep the direct ground-impact branch separate. Preserve the launcher
notification with instigator, projectile, goal and interception XYZ.
Track available zigzag readings through the transition after nine ticks.
Keep unavailable readings explicit. A destroyed object cannot be
queried for a later pose.

Compare the two native streams and probe neutrality as in T659.
Group by operation and keep activation, actual hit, split, lost
projectiles and damage prevented separate. Derive the damage to the
target from observed health. Compare both defended arms with the bare
arm. Report full, partial, absent or unobserved protection. Reject
a protection claim based solely on parent loss. Test sensitivity to
a changed beam recipient, muzzle parent, child count, child pose,
impact or target HP. Do not generalize from one round to a full
four-round rack or from a timed capture to a terminal match.

This extends the T659 review of the pinned game packages. The earlier
[multi-round results](../reference/fixtures/T224/launch.tsv) used
preloaded ammunition and different commands. Only a first launch is
ordered here.
