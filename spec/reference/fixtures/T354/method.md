# T354 | Travel reference

Selection seed 3840 scheduled each of the 87 T347 lab-eligible actors once. The
other 588 IDs retain their T347 decisions. These are choices for the small
lab. They do not infer whether deferred actors can move in other conditions.
Windows A (0 through 2), B (3 through 9), C (10 through 16) and D (17 through
23) partition the 24 groups. windows.tsv identifies their separate plans.
All 48 scripts and per-case plans matched the single full plan byte for byte.

## Evidence

Each group ran an ordinary script and its observer version on the same T305
or T348 field, with simulation seed 9821. The reference runner was pinned to
the build, mounts and independent scenario inputs listed in each manifest.
These are bounded trials through completed state 300 or 365. Script ticks
follow the event stream. Do not convert them to completed states.

* identity.tsv binds each script and field to its plan, native recording and
  receipt. The window pins files include stream lengths. archive.tsv counts
  bytes of retained per-case files, attributing shared hardlinks to the first
  case. This omits file-system overhead and separate plans and indexes.
* The window neutrality files compare ordered common markers, states, checks,
  army 0 views and ordered entries from the paired references through the
  cap. A dash in a first-difference field means equal. The probe-only rows
  omitted from common markers are body, bounds, point, clock, change and
  contact. A schema check used the probe itself for trajectory extraction.
  Candidate evaluation is separate.
* The window actors files distinguish Moving, measured motion toward the
  first target, changed heading with progress toward the replacement, and
  settling. A genuine interrupted stop requires Moving at the clear and stop
  tick, followed by at least two identical stationary XYZ samples at the
  tail. Already stationary actors count separately. The movement sample
  precedes orders at the same script tick.
* A dry traversal requires a crossing from X < 48 to X > 48 with level or
  raised terrain as specified. For a beach crossing require surface above
  terrain and Water. On return require terrain at least surface and Land.
  transitions.tsv gives first depth, first sampled layer, OnLayerChange
  callback and first sample with both conditions for each leg. The latter
  supplies world XYZ and WXYZ, terrain Y and surface Y. Hard shore refusal
  remains covered separately by T347.
* routes.tsv gives requested selector, slot, root-to-slot order and model
  scale as binary32 bits. Watch order is significant. UEL0001 uses the
  ope3001 watch alias. XRL0403 uses XRL0404's model. Join to V2.2 signed
  parent-local controls by model, ID and slot. providers.tsv records actual
  reference model reads by actor and action reads by group. A loaded action
  does not establish playback or attribute it to a specific actor.
* For every script tick 5 through cap minus 2, the matching probe events.tsv
  carries body XYZ and WXYZ, Moving, layer, terrain and surface height, world
  bounds, and world XYZ and forward direction of each observed route member.
  Coordinates use simulation units with Y up. Clock fields are reported
  seconds, rate and duration when available. Keep them distinct from signed
  per-action phase and controller order. A forward vector leaves slot roll
  unresolved. Exact local rotations, fractional blending and intermediate
  controllers require separate evidence where missing.
* contacts.tsv gives the first measured owner-local XYZ and first and last
  script ticks for each OnAnimCollision selector. Every callback remains in
  events.tsv in original order. A same-tick point sample can refer to a
  different controller stage. Apply the T347 strict local Y cutoff
  (binary32 3dcccccd) at the actual collision read. Keep surface contacts,
  diagnostic world samples and local callbacks distinct.

## Pins

| Input | SHA-256 |
| --- | --- |
| T347 eligibility | bd6337f9959f6823430e69e0b03f8866b07740855fca757668e8e8e5b7bfb292 |
| Full selection | 921a44eb167ccbf1fd4fcd51ca7904f1e95084a0ecbdacf68e8a9fb8cfb2e131 |
| Full cases | 79bc0dc599edc28618afa9b45cf79fe4fca90f856f8fa229168165b4995f79b0 |
| Selection input | 52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e |
| Reference runner | 456368cdc06cded97e1ab183ed38a1400204ba03def08d19bcb00f67b40862c8 |
| Crossing observations | 2fca613f02edf0188a63e51673ba612d52cb2648647df11ae0b28373e8c241b6 |
| Mounts | a21a476bc1bad664f1af6809906fc02f650d9a68269453389d2113d03ed49141 |

Engine commit 3478e1617c8d20e97d5ec1789c58b70ebf759406.

## Negative watch example

Group 1, XSL0301, reported no OnAnimCollision for either foot. Of 294 sampled
body poses all had zero QX and QZ and body Y 16. Left_Foot slot 10 reached
a minimum sampled Y above the body of 0.10447311401367188 at tick 20.
Right_Foot slot 11 reached 0.10373115539550781 at ticks 217 and 237.
Both exceed the contact threshold. These are diagnostic samples, and
do not establish the pose at every internal collision update.
