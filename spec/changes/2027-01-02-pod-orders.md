# T778 · Commander pod reclaim and direct capture

Use one ordinary/probe pair on the pinned T731 Yard field with T771
settings, seed 9821 and cap 720. Test the open UEA0001 reclaim and both
commander pod captures. Repeat UEA0003 reclaim as the positive control.
Keep this local diagnostic separate from lobby or replay exchange.

## Applicability

T306 lists UEA0001 and UEA0003 as selectable Air pods with Capture
and Reclaim enabled. The pinned simulator's mobile pod assistance
dispatches reclaim on the owner's focus. It has no capture dispatch.
The ordinary Capture command accepts a carried pod with the capture
category and a completed, live, capturable, nonallied target. Automatic
pod assistance yields to a queued command. This permits a direct test
on an existing child. The T419 owner-only rule applied to that trial.
Do not credit capture from an owner order. Leave station pods outside
this pair. Sources include T416 work, T419 children and visits, T771
service and the pinned engine's pod assist and command eligibility
checks. Runtime dispatch, work, return and completion remain unmeasured.

## Inputs

Hold both initial commanders. At script tick 5 create these rows in
order, each owner then its friendly and hostile UEB1101. Use Land,
terrain Y, identity orientation and hold fire. All owners and friendly
targets belong to army 1. Hostile targets belong to army 2. Keep
normal resources, rates, authority and automatic pod behavior.

| Owner and X,Z | Expected child | Friendly X,Z | Hostile X,Z | Reclaim | Capture |
| --- | --- | --- | --- | ---: | ---: |
| UEL0301_engineer 102,202 | UEA0003 | 106,202 | 98,202 | 180 | 240 |
| UEL0001 118,160 | UEA0001 | 122,160 | 114,160 | 460 | 560 |

At 15 issue T419's normal LeftPod enhancement task to the new UEL0001.
Check actual completion and the same owner's child. T419 first saw
that child at 418 and attached at 441. These are observations, not
deadlines. Never create, replace, force-detach or reposition a child.

At each reclaim tick order the idle **owner** to reclaim its untouched
600 HP friendly target. At each capture tick issue one T416-style
IssueCapture to that lane's **child only**, targeting the original
hostile UEB1101. Preserve an existing automatic pod queue entry (29).
Do not clear orders or change auto mode. Require the unique living
owner-created child, expected army and registration, no competing work,
and the original live completed hostile site with IsCapturable true.
Record the pre-order queue, attachment and eligibility. A failed earlier
reclaim alone does not block a valid capture. Keep skipped, refused,
stalled and partial cases. No retry in this pair.

## Measurements

Issue before polling 5–718 inclusive. End at 719. Follow T771 object
lifetimes, physical parent, owner, anchor, layer, attachment, local
economy and queue depth. Record all queued command types, focus,
reclaim target, repairing, reclaiming, capturing and work progress.
Follow both armies at each original site by ID, unit type, XZ, HP,
progress and army. Capture can replace the entity. Preserve one-sided
absence, both-site overlap and later unrelated work separately.

* Require child reclaim state on the exact friendly target, falling
  target HP during that state, OnReclaimed on that target and removal.
  Preserve zero actor progress. Report shared work only. Exclude
  autonomous prop acquisition after removal, even on the same lifetime.
* Require the directly ordered child's own Capturing state, focus on
  the original hostile entity, positive progress, capture callbacks
  and completed transfer to army 1 at the same site. Track command
  21 separately from execution. Record the old and new identities.
  Reject a wrong parent, another actor's transfer, a missing sample,
  queue-only activity or a recycled ID counted as the original child.

Probe calls, reads, beam and emitter selectors separately from slot
watches. Apply T419 and T771 numeric controls and binary32 scale.
Read UEL0001 paths 0/1/5/20 and 0/1/5/10/15/25, UEL0301 paths
0/3/19 and 0/3/7/14/16/23, pods and observed anchors 0/1, and
UEB1101 0/1/7 plus 0/2/3,4,5,6. Keep per-tick world body XYZ/WXYZ
from Lua XYZW, slot XYZ and forward, local XYZ/WXYZ and contributing
controllers, arm angles, fractional clocks, holds, release and return.
Mark inferred rotations and unavailable fields. Compare every live
state, view, check, ordered entry, common marker, order and outcome.
Require probe neutrality on both providers before service credit.
Separate native reports, post-cap tails and script ticks from beats.
