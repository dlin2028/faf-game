# T347 | Ground movement and contact screen

## Runs to implement first

Use drivers.tsv in row order. Start with watch-flat and watch-slope,
then shore. Each names one ordinary and one measured scenario with
the same script orders. Watch-wide is an optional next group. These
are proposed inputs. No new run is claimed here.

Use T305, seed 9821. Hold both commanders. Spawn the four listed army 1
actors at tick 5 in Land with Y 16, WXYZ 1 0 0 0 and hold fire. For each
move or replacement clear current commands, then issue one individual
move. Read terrain height at dry destinations. Use surface height for
wet destinations. Do not warp or force the motion, layer or animator.
On the scripted stop clear commands then issue stop. Record both calls.
Use identical inputs in both variants and compare tick-indexed states,
checks, views, ordered entries and shared markers. End at script 299,
state cap 300. Use the previous per-tick observer stage before orders.
A matching cap does not establish replay completion.

* Flat and slope isolate the effect of crossing X 48. The ground is 16
  through X 48, gains 1/8 per horizontal unit to X 96 and holds at 22
  to X 160 on the slope. Flat stays at 16. Use Z below 144. The two
  runs share spawn, path, heading and timing. Four parallel lanes
  have 24 units of center spacing, all bend toward increasing Z by 12.
  Their closest nominal lane bands are 12 apart. Manage path excursions
  separately. Keep at most one six-cell mover in such a group. Isolate
  wide actors or reduce to the same actor and location if bounds overlap.
* Shore starts four actors on dry ground in the flat variant, with
  40 units of X spacing. Ground drops from 16 at Z 143 to 4 at Z 144,
  with water surface 12. The outbound target is Z 158, then Z 116.
  This is a steep boundary. Hover and AmphibiousFloating support Land
  and Water. A blocked approach is possible. Keep boundary refusal,
  approach without crossing and actual transitions distinct. No layer
  change should be claimed solely from a path request.
* For variation, sample other eligible movers in table order within
  reason groups. Preserve actor positions, time and heading on a
  reduction. Keep XRL0302 apart from enemies. Ordinary Amphibious is
  Land/Seabed, distinct from Hover and AmphibiousFloating on Land/Water.
  Neither classification guarantees crossing this field's drop.
  Land alone has no scored submersion behavior in these drivers.

## Measurements

Record body position and WXYZ, Moving, layer, terrain and surface
height at the actual body, world collision minima and maxima, and
the ordered numeric slots in route with XYZ and forward direction.
Use 17 significant digits. Preserve signed zero. Read direct callback
inputs before making other queries. If available, record elapsed
walk seconds, rate and duration during motion, turn and settling.
Resolve walk by AnimationWalk, including URL0402 group 263 A001.
Record attachment XYZ and orientation in the consumer stage when
available. A direction observation leaves roll unknown.

For existing callbacks only, wrap OnAnimCollision preserving argument
and return values. The pinned engine delivers a case-sensitive name
and local XYZ. It obtains the point by subtracting the owner's world
translation from the watched world bone translation and rotating by
the conjugate of the owner orientation. A local Y strictly below
binary32 3dcccccd triggers on entry. At or above the threshold the
watch rearms. Do not count every below-threshold sample as a callback.
Optional terrain collision checks separately use surface Y strictly
greater than bone world Y. OnAnimTerrainCollision and
OnNotAnimTerrainCollision carry name and world XYZ on transitions.
Keep these distinct from local contacts. Layer, terrain type and
horizontal-motion change callbacks carry new then old. Do not install
new watchers. A successful lookup or observed bone motion does not
prove a callback or collision response.

Score progress using measured body displacement along the requested
leg and Moving samples, with tick of first motion. Score a turn from
changed heading and displacement toward the second leg after command
replacement. End movement credit needs actual motion. Score stopping
only if movement was still underway when interrupted, later Moving
is false and the body stays at rest. Separate arrival before stop.
prior-stop.tsv records all eight T305 flat/slope controls still moving
through tick 298 after IssueStop at 234. A slope boundary requires
body samples on both sides of X 48 and measured terrain gain. Body Y
can differ from terrain. For shore require dry then wet samples and
a measured layer change. Record reverse separately. Route requests,
height at the waypoint, or a diagnostic transform by itself receive
no boundary credit. Require the same timeline and callbacks across
reference and candidate and verify ordinary/probe neutrality.

## Inputs and selection

sources.tsv pins the T306 fields, V2 tables, prior T305 readings and
combined344 screen. The prior contact rule is from read-only inspection
of the pinned scfa-re collision consumer. No original files are needed
in the implementation handoff. The generated motion labels in the
tables omit the RULEUMT_ prefix. Use T306 flags, collision and
capabilities for exact speed, acceleration, turn rate, footprint,
slope and motion restrictions.

Of 675 IDs, defer 408 without motion, 102 air, 41 naval, 11 without
a verified start, 25 presets and URS0201 with Water start and
alternative Water mode. A factory Move command by itself can describe
a rally point. The 87 base candidates have a Land start, mobile flag,
move and stop commands, positive speed and turn rate, permitted slope
above 1/8 and matching model and scale keys. There are 45 Land,
17 Hover, 18 Amphibious and seven AmphibiousFloating. Four T305
controls already have movement and collision observations. The other
83 are additional. None has explicit terrain credit in combined344.
These choices constrain this small-field experiment only.

eligibility.tsv lists each ID once. PreviousRead records a prior
reference model read only. Foot is the collision watch set in query
order. Land and wet list movement emitter points, with wet resolved
according to mode. A zero is a valid root. A dash means no observation
in that field. UEL0001 uses query alias ope3001 on the same model and
slots 24 and 23. XRL0403 resolves to XRL0404's model. routes.tsv
keeps all watch chains, planned shore points and affected emitter
chains. Join exact signed local XYZ WXYZ to V2.2 controls by ID and
slot, with scale from roster. staticFirst gives the earliest structural
difference. walkGroupAtSlot gives action group and first differing
contributor. These are combined344 structural leads, not proven live
errors. A missing walk difference does not establish equivalent firing,
controller activation or foot planting.
