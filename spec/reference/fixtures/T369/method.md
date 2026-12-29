# T369 | Cybran source upgrades

The positive T360 loads in loads.tsv all use winning FAF 3840 definitions
and units.scd reference actions. S43 and S33 load the URB3102 source,
URB3202 replacement, then group 229 immediately after its replacement model.
S53 and S10 show the same order for URB3201 to URB3104 and group 231.
Indices count successful reader reads excluding stat. Each row includes
the original recording and access digests. All four original jobs passed
their full state and check comparison. A read does not determine a
particular unit's exact completion fraction or order time.

Use the T361 structure source animator contract. Source and replacement
are distinct entities. Set the source action to zero rate and seek once
per update according to the replacement completion fraction clamped to
[0,1]. A stalled or paused fraction keeps its pose. Successful completion
reveals the target and removes the source. Interruption removes the source
animator, returning the upgrade contribution to rest. A reset of independent
controllers cannot be inferred from removal of the upgrade animator.

Compare with sim-92 manifest
b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.
Use inputs.tsv and values.tsv in T361 format. Each matching model slot
has one refSha256 over all signed XYZ WXYZ records in little-endian
binary32. Duplicate one-element columns through the clip. anchors.tsv
lists 32 unequal contributing rests. unbound-anchors.tsv lists the
remaining unbound child, which inherits parent motion. Additional
replacement-anchors.tsv contains 22 URB3202 and 11 URB3104 unequal rests.
Keep the generated slot selectors. No source model renumbering is needed.
endpoints.tsv compares only exact name correspondences found in the
reference source and target. Do not substitute source final transforms
for target rest. Channels with no corresponding slot have no binding.

* URB3102 group 229 has 101 keys, duration 40555555, model scale 3e000000.
  All 26 tracks bind. All 26 rests differ in the baseline. The source
  sonar targets Light07 on 0,1,13,17,18,25 and the root. Idle effects
  use the root with Y offset -0.8. Source build rate 13, target build
  time 780. Base sonar radius changes from 160 to 288, vision from
  20 to 24 and energy maintenance from 20 to 100.
* URB3201 group 231 has 400 keys, duration 40d4cccd, scale 3e19999a.
  Bind 0 through 10 only. One extra reference track has no matching
  model slot. Light 11 has no key and inherits from 1. The source
  build rate is 20 and target build time 2400. Base radar radius
  changes from 200 to 600, vision from 24 to 30 and maintenance from
  150 to 2000. Target omni radius is 200.

progress.tsv and stages.tsv are calculated isolation cases with identity
body and only the upgrade contribution. Round to binary32 after multiplying
duration by fraction, after dividing last key index by duration and
after multiplying those results. Use V2 interpolation and join the
sample with inverse unscaled rest. Scale only resulting XYZ. Join to
the starting scaled local then to the resulting parent. Preserve signs.
Half and hold repeat exactly. Cancel-rest removes only this controller.

## Additional radar controls

Source and replacement use independent local X rotators at Dish01, Dish02
and Dish03 on 8,9,10. On intel enable start each missing routine. Drive
to zero at speed 5, wait for arrival, then wait 1, 21 or 51 ticks
respectively. Start free rotation from zero speed with acceleration 5.
Alternate target speeds -15 and +15, returning to zero after each and
waiting for each target speed. Each return to zero takes one random draw.
Wait an additional 11 ticks below thresholds 0.4, 0.5 and 0.6 for the
three respective dishes. On disable request zero speed and stop each
routine. URB3104 adds a local Z rotator at Spinner slot 1, enabled speed
3 and acceleration 0.1, disabled speed 0 and acceleration 1. These are
functional arguments from the reviewed controllers. The isolated stages
exclude live dish and spinner rotation. No paired observation of total
dish WXYZ, sequencing against the upgrade or random cursor at a specific
fraction is available here.

For a focused pair, issue one upgrade on a fully powered source, pause
after positive progress, hold for 15 ticks, resume and observe completion.
Repeat with cancellation after the hold. Include an idle same-type
control and maintain identical intel on/off orders in both arms. Sample
source and replacement separately and record power and first changed
draw along with pose. A missed upgrade or a replacement without positive
progress cannot establish these timed controller effects.
