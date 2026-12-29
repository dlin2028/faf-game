# Additional actions read by the 3840 engine

Use the [attachment rules](2026-12-29-attachment-actions.md) with
the existing [V2.2 declarations](../v2/attachments/actions.tsv).
Include the eight T246 reads missing on sim-86. Keep the twenty
other declared model/action combinations without a proven read
outside the install. Use only the measured gameplay controls.
Keep DEL0204 and the UEF sonar models at their retained providers.
Reject duplicate loads and unmatched duration or scale.

## Construction water motion · T260

Extend the URL0105 water recipe to URL0208 and URL0309.
Keep the 28 samples, 0.9 second duration rounded to binary32,
active motion through transition and a held final key.
Apply relative motion to root, numeric supports 1 and 2 and
the named tools, wakes and exhausts. Keep names paired on
1 and 2. Parent the two exhausts to those supports in order
(9, 10 and 10, 11 respectively). Restore each side's own
left and right bindings. Back_Wake uses 8 and 9 respectively.
Scale each selected control once. Verify every constant channel
against its own digest even when the expected key is at rest.

In A29 entity 5243051 has a first observed active clock of
0.1 seconds on script tick 12960. Rate is +1. The final value
is 3f666666 at 12968 and again at 12998. The intervening zero
start is inferred. Check signed world position and direction
through both transition and hold. Keep opening priority above
the layer controller.

## Upgrade seeks · T260

Reproduce [registered actions](../reference/fixtures/T260/animation-timing.tsv)
on UAB1202, UAB3201, UEB3102, UEB3202 and URB3101.
Retain the native zero playback rate and explicit seeks by
successor completion. Do not implement continuous playback in
the provider. Distinguish the current fraction at creation and
the prior sampled completion during a later seek. Check activation,
a repeated seek and the last observed frame independently.

UAB1202 and the two UEF sonar models have a constant root binding.
Leave sonar slot 21 directly inherited. On UAB3201 use the held
root and the 46 ordered values of B01 at 3 below it. The root's
key equals rest and still affects relative composition. Place
Light 6 below 3. URB3101 has no root binding. Its active track 1
is a direct child of 0. Place Light 11 below 1. Keep both lights
unbound in their respective actions. Do not force any other
binding solely to reproduce a track count.

Use the signed local table and the [recorded seeks](../reference/fixtures/T260/branches.tsv).
Require the URB3101 root, animated parent and inherited light
at the actual engine reads. Check the first sonar upgrade with
and without its inherited point and verify a control case before
the next upgrade. A file read without an observed activation
establishes the timing resource only.

## Hover engineer · T261

In A39, after correcting target choice, the next failure is the
UAL0105 water effect at tick 5129. Preserve all eleven numeric
slots in [order](../reference/fixtures/T261/A39-5129-local.tsv).
Keep 10 under 1, with all other nonroot slots directly below 0.
AOpen01 binds 0–5 and 10. Keep 6–9 unbound. Retain the matching
seat and left wake. The opening is paused at zero with displayed
rate −1 throughout 5117–5135. Compose even the rest-valued root.
Front_Right_Wake at 7 has Y 17.330026626586914 below 17.5 and
enables a lifetime draw of 133. Check all 209 positions and signed
forward vectors. Never hardcode the selected slot or cause a
specific draw.

## Signed rotations

Use the default adjacent-quaternion continuity check for every
other generated track. Three measured channels cross hemisphere
boundaries. Preserve the signs on UAL0105 AOpen01 slot 3 at
frame 35, URS0103 ASink root at 227 and 299 and URL0309 AWheels
slot 2 at 1. For these tracks in sim-87 require the exact
ordered seven-word [channel digest](../v2/attachments/layers.tsv)
even when the transition is absent. Reject a different track,
omitted sample or a changed sign. Apply normal short-arc
interpolation at fractional phases. Retain the preceding rule
unchanged on older editions.

## Falsification

Compare expanded frame words, scale, controller timing, ancestry,
each available measured world pose and body, then uninstrumented
T246. Include A29 through 13300 and A39 through 5129. Verify
T114, T04, T03, T07 and all earlier contact and upgrade cases.
Record earlier divergences, different outcomes, missing files
and states ending before a natural result.
