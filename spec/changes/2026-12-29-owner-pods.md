# T419 · Construction pods and their owners

Follow the [T416 service trials](2026-12-29-engineer-service.md)
on the same flat field, pinned engine, armies and seed 9821.
T306 lists commands on UEA0001, UEA0003 and XEA3204, but has no
independent T06 land creation evidence for any of them. Let the
owner produce its pod. Never create the child directly or order it
to perform a service in this trial. Do not attribute an owner's
command or an ally's health gain to an idle pod.

## Pilot

Use `podPilot` for an ordinary and observation arm per owner.
At script tick 5 create the army 1 owner at (96,16,96) on land
with identity orientation and a UEB1201 at (104,16,96). Hold
fire on all spawned actors and the two starting commanders.
Use the UEL0301_engineer preset for UEA0003. The owner receives
the order. Use XEB0104 for XEA3204. T306 lists no repair command
on that station. Add one allied UEL0105 at (108,16,96) and issue
the order to that engineer. This tests independent station support.
Keep ownership and work subject distinct.

At 80 set the generator to 2150 of 2500 HP. This structure has
zero regeneration in [T306](../reference/fixtures/T306/behaviors.tsv).
Issue repair on the existing generator. At 100 clear commands on
the same actor and at 140 reissue repair. Record target state before
damage, after the order, at clear, immediately before reissue and at
498. End at 499 and compare through beat 500. Record a completed
repair before the clear or in the gap as such. Require the ordinary
and observation arms to agree on live behavior.

## Second pair of owners

Use `podOwners` for UEL0001 and XEB0204. Keep the station setup
and clock unchanged. XEB0104 and XEB0204 automatically create
one and two XEA3204 respectively. Their nominal scan ranges are
15 and 25. The target and helper both lie within both ranges.
Record each child separately. Never infer a second child's work
from the first one's successful activity.

For UEL0001 issue the ordinary LeftPod enhancement task at 15.
It has no prerequisite, costs 120 mass and 2400 energy, and
requires 400 build units at nominal rate 10. Use the same
UEB1201 and no helper. Record enhancement presence at each
census. The LeftPod uses AttachSpecial02, numeric 20 under 5.
AttachSpecial01 belongs to RightPod, which requires LeftPod.
Keep the second enhancement separate. Damage and order at 500,
clear at 540, reissue at 620 and compare through beat 1000.
Preserve the two starting armies and their normal resources.
Require observations of both enhancement completion and the child.

## Observations and limits

Use [T76](2026-12-27-engineering-pod.md), the [V2 model choice](../v2/attachments/roster.tsv),
[numeric controls](../v2/attachments/controls.tsv) and
[measured selectors](../v2/attachments/queries.tsv). UEL0301
AttachSpecial01 is 19 under 3. XEB0104 AttachSpecial01 is 5
under 1. XEB0204 also has AttachSpecial02 at 6 under 1. UEL0001
has AttachSpecial01 at 21 under 6 and AttachSpecial02 at 20
under 5. Resolve every contributing ancestor to slot 0, reject
cycles and unresolved slots. Include owner build emitters and their
parents. UEA0003 uses the UEA0001 model. Both have a numeric build
point at 0. For XEA3204 follow 0, 2, 4, 7 to Arm_Muzzle.

On the observation arm sample each tick after orders. Record owner
and pod entity, unit ID, parent ID, layer, attached state, focus ID, building and repairing
flags, work progress, build rate, health and army supply. Observe the
allied engineer independently. Include body XYZ and signed WXYZ
from Lua XYZW, then world XYZ and forward on each numeric point
in parent order. Keep exact binary32 components, including signs.
Observe owner attach and detach callbacks with actual selectors.
Close the listener at the end marker. The first observed child is
an upper bound on its creation time. Preserve missed callbacks,
unresolved associations, idle periods, shared work and absences.
Station attachment handlers can omit the general listener event.
Use measured parent, attached flag and exact positions independently.
World forward does not determine a full rotation. Leave unmeasured
controlled WXYZ, masks and intermediate phases open.

Require a pod's own repair flag, focus on the measured target
and overlapping positive HP change for a focused repair observation.
Distinguish a pod following the worker or owner from a pod focused
on the target. Shared progress cannot establish the pod's individual
resource charge. A service interruption requires actual pod work
before clear, a stop, and work again after reissue. A return requires
the same child to leave and rejoin its owner. A later entity is a
replacement only with evidence for the preceding loss and a new
owner association. Presence alone cannot establish any operation.
Keep independent direct repair, reclaim and capture open.

Check for a wrong owner, missing child, unchanged health, wrong
focus, skipped return, lost sample or changed signed point. Compare
ordered markers and the complete state, check, view and entry
streams, keeping native report gaps and post-cap tails separate.

## Station replacement

At tick 110 in the XEB0104 pilot, the sole XEA3204 had 50 HP,
focused on target 2, reported repair active and was in Air with
itself as parent. The helper was idle. Use `podReplacement` at
that tick in a new pair with the same setup and a 900-beat cap.
Apply the T333 targeted Normal damage pattern from the second
army's starting commander for 100 HP. Do not alter health through
a setter or create a replacement manually. Mark an absent target
if no pod is available. Otherwise record source, victim, damage,
health and first observed destruction. The probe may also observe
the victim's death callback without cancelling it. Filter dead
children from this pair's live census.

Require the damaged entity to have been independently observed
and subsequently destroyed. Require a new lifetime after a confirmed
empty interval, joining that same station. Numeric IDs can be reused.
Here ID 4 was killed at 110, absent through 361 and its old handle
reported destroyed at 116. ID 4 reappeared at 362, focused on
repair at 363–409, joined the owner at 457 and first matched the
socket position at 458. Split the histories only when destruction
and a gap are both evidenced. Never infer a same-child return across
that boundary. Keep the replacement's renewed work
and the target outcome separate from replacement. For every pod
report the first parent and attached observation and the first
exact socket position independently. These can differ by a tick.
