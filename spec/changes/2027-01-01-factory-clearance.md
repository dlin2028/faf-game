# T722 · Seraphim land factory production and clearance

## Scenario

Use the [Syrtis Plateau harness](2027-01-01-storm-replacement.md)
with the same pinned terrain, seed 9821, army setup and diagnostic
mounts. Check [the production option](../reference/fixtures/T306/build-options.tsv)
for XSB0201 building XSL0202. The earlier upgrade test does not
cover this order. Exercise this operation on installed sim-132 without
an override. Keep each script's ordered input identical across readers.

Use the existing industry resource schedule. At script tick 5 grant
one million energy with storage, create an army 1 land factory at
(322, 36.9140625, 186) with identity orientation and grant 1,000
mass. Top up 1,000 mass every twentieth tick. Use hold fire on the
factory and both starting commanders. At 10 request an eastward
rally point (338, 36.890625, 186). At 12 queue one XSL0202.
Compare continuous production with a pause at 210 and resume at
225. Poll before issuing orders. End at 549 with a cap of 550.
Use script ticks for callback timing. Do not assign a script
observation to a completed engine state by its number alone.

## What to measure

Keep one ordinary recording and one probe per schedule. Record the
entity list, work fraction, pause, focus, parent and completion on
every tick from 5 through 548. A rate of 40 against 1,600 work units
suggests 400 active ticks at ten ticks per second. Measure actual
delays. In the pause branch require 15 unchanged partial samples while
paused, then increasing progress on the same product. Measure resource
use, completed and detached state, movement and final position.

The factory's Attachpoint 15 is under root 0. Check the numeric slot
against the named query. Track build sources 18 and 16 under 6 and 1
respectively and the actual effect targets. The product attaches by
selector -2. Separate the controller on factory slot 15 from the
product's own root slider. Watch build start, pause, resume, completion,
movement order, detach and busy state. Preserve natural call order,
arguments and return values. A missing observation stays open.

The two horizontal exits relative to the factory are (+2.75, +0.35)
and (-2.75, +0.35) in XZ, with spins of +90 and -90 degrees.
Use the closest exit to the first queued rally, checking the choice
at start and finish. On a tie use the first declared exit (+90).
The [longer run](2027-01-01-factory-arrival.md) distinguishes the
default south point from the appended east destination. Measure actual factory height after foundation placement.
Check the move-off request before detach and sample the product
relative to the release socket. The clearance test uses squared
horizontal distance strictly greater than the square of half the
larger horizontal product extent (1.1 world units). Distinguish the sampling time from
the test two ticks later. Confirm observed clearance and subsequent
movement independently.

In the probe, retain world XYZ and WXYZ for each body, clocks including
holds, and available position and forward measurements for each
watched slot at the controller transitions. Include product root,
pelvis, leg chains 3/8/10 and 4/9/11 and their effect slots 15/16.
Record actual motion and collision notifications, including absence
within the sample.

The reviewer measured a factory clearance threshold of 0.3025
square world units. The height-control requirement is an initial
0.5 world units at speed 100. During construction the requested lift
is 0.5 times the remaining fraction and speed is the cube of completed
fraction. The effects worker updates every two ticks. Distinguish
requested values from measured root motion and from callback times.
A gap in a wrapper's output cannot prove that an earlier cached
function was never called. Compare any matched slider or beam
requests only in the observation scope that captured them.

Use the [screened controller procedure](2026-12-28-simulation-attachments.md)
for time-dependent local XYZ and rotations where observed. Encode
binary32 words explicitly. Native asset data stays with the reviewer.

## Comparison

Check the reference writer and reader, then the installed reader.
Reject a changed factory, product, rally, timing, registration or seed.
Compare each live state, view, ordered entry, scheduled check, marker
and outcome. Require ordinary and probe agreement on common inputs
and live behavior before crediting observed operations. Require a
partial build, progress, completion, release and rollout for factory
coverage. Credit pause only when held and resumed. Identify the first
unequal field, entity, operation and inputs. Test changed timing,
selector and missing progress. Report suffix differences and missing
reports separately. The controlled field is local evidence.

## Coverage and reduced cases

Keep the ordinary census as a live control. For a release measurement,
credit the observed factory only after a neutral probe sees the same
product attach to Attachpoint, take a move-off order, detach and move
east. Measure the factory unblocking and its release-position query.
Require the complete motion and position samples at these calls.
A missing operation cannot pass. A missing required sample makes a
trace incomplete. Keep mismatched candidate operations separate from
missing reference evidence. Credit movement for the product only after
a completed release. A stop while still inside the factory is insufficient.
For T726 also require a subsequent Stopped notification and at least
ten stable position polls. Treat the getter and requested goal separately.
Retain the Euclidean XZ distance in map units.

To minimize a production failure, isolate the selected factory, keeping
its coordinates, original cap, commands and role. When selecting a support
site retain both headquarters ahead of it in the original order. When
selecting a research site keep only that site. Generate the ordinary
and observed arms together. Reject an unknown source, a shortened case
or a changed plan. A one-site clearance case has no further site reduction.
Compare against a fresh recording before making claims about a reduction.
