# T357 enhancement operations

## Contract

Keep the ordinary [paired runner](../../tools/differential/README.md),
its pinned FAF 3840 inputs, T305 flat Actor Lab field and match seed 9821.
Use one unenhanced support commander from the [T306 enhancement
table](../reference/fixtures/T306/enhancements.tsv) with an independent
observable effect. An assignment, a registered preset, a script marker,
a positive work fraction, a resource change or a callback alone cannot
establish an applied enhancement. Keep the native command queue in
charge of all enhancement work. Do not set progress, grant the enhancement
directly or force its downstream effect.

For each fixed timeline emit ordinary then measured cases. Keep spawn
positions, armies, orientations, funding, command arguments, queue
clears, order and script end identical. Record an interrupted attempt
followed by an independent reissue and removal. Include a negative
case that never requests application. Hold fire throughout. Never use
an observer result to decide when to issue or cancel work. Use 17
significant digits, preserve signed zero and component spellings.
Retain script ticks separately from completed engine states.

Measure the starting state before any order. Log script-stage samples
before each command, identifying owner, installed state, actual work
progress and the affected control. Where available retain named native
work callbacks in dispatch order, forwarding the original arguments
and results. Separate begin, rejection, cancellation, application and
removal. Distinguish an interrupted attempt with partial progress and
a return to baseline from a clear before activation, an enhancement
completed before clear, or a persistent stall. Credit a new application
only after a baseline without it and a subsequent observed transition
to installed with the expected effect. Likewise removal requires that
this application was active before the removal order and then becomes
absent with the expected restored effect. A stale initial state cannot
earn transition credit. Charge no enhancement or interruption coverage
to setup, orders or a negative control with no transition.

## Comparison and falsification

Validate the complete reference event grammar, entity identities,
schedule and argument values. Require one observation per scheduled
tick and reject missing or nonfinite reference observations. Count an
unequal candidate field or dropped event as a difference and retain
the first unequal operation. Compare full ordered streams separately
from keyed actor observations. Evaluate each provider's evidence of
activation and each affected interval independently. An unobserved
action on both sides stays unobserved even if the capped recordings
agree. A provider disagreement is a difference within that operation.
Check the ordinary/probe shared markers, all live states, scheduled
checks, six ordered lanes and cap tails using the existing paired
procedure. The cap does not establish an outcome.

Test the positive, interruption, subsequent application and restored
control. Also test no activation, a stale initial enhancement, wrong
control value, skipped sample, wrong owner, wrong tick and early clear.
Keep any rejected native scripts separate from successful runs.

### Observation windows

Use one actor per case. Store numeric script ticks for first request,
clear, retry and removal with strict increasing order. The initial
window ends with the sample before the first request. The attempt
runs through the sample immediately before clearing. The following
rest window ends before retry. The application window ends before
removal, and the removal window runs through the final script sample.
Measure progress between zero and one, installed as a boolean, and the
affected control in native units. A terminal sample alone is insufficient.
Record first witnessed fractional work, the return to idle and the
first confirmed changes to the control. Require a baseline before
each issued action and stable evidence at the end of its window.
Retain application and removal results separately. On an idle control
record the same observations but no requests. Do not infer an idle
action from a missing read or accept a malformed value as false.

### First command pair

Use unenhanced UEL0301 at (100,16,96) for army 1, WXYZ (1,0,0,0),
Land, fire hold. At tick 5 follow it with URB1301 at (48,16,96)
and URB1302 at (48,16,72) and (48,16,120), same setup, for funding.
All actors are independent of the existing held commanders. Use
SensorRangeEnhancer in LCH with no prerequisite, then
SensorRangeEnhancerRemove in LCH requiring SensorRangeEnhancer.
The specification reviewer identified 600 mass, 20000 energy, 3000
work and base build rate 56. Removal uses 1 mass, 1 energy and 0.1
work. Request at 15, clear then stop at 100, reissue at 130, removal
at 740, end 799 and state cap 800. The idle control ends at 119 with
cap 120. Use IssueScript on just the support commander with TaskName
EnhanceTask and Enhancement equal to the requested registered name.
The [measured interface](../reference/fixtures/T357/observations.md)
supersedes the [initial proposal](../reference/fixtures/T357/requirements.md).

Observe GetWorkProgress and HasEnhancement for the installed item.
Check GetIntelRadius for Vision (26 to 45) and Omni (16 to 80)
in world map units. Confirm the effective baselines and active values
before using those targets for coverage. Log stored mass and energy
and their usage separately from the intel effect. Wrap only existing
OnWorkBegin, OnWorkFail and CreateEnhancement on the
measured actor. Log their first incoming work or enhancement argument.
The comparison must retain any differing callback ordering and report
the first changed signal. Work in this trial is a stat transition.
Make no claim about an unobserved beam, attachment or contact.

### Corrected observer

The first active diagnostic used a direct instance listener for
OnWorkEnd. At 667 it observed the end but no CreateEnhancement call.
Vision and Omni stayed at 26 and 16, and the removal failed at 741.
The reviewer identified shadowing of the state's completion handler.
Do not install the OnWorkEnd listener. Preserve the failed probe and
both unchanged ordinary inputs separately. Retain the OnWorkBegin,
OnWorkFail and CreateEnhancement observations, and verify neutrality
again before attributing results to the ordinary operation.

## Reproduction and scope

Run `node tools/differential/main.mjs plan --family enhancement --out NEW_DIR`
and `node --test tests/differential-enhancement.test.mjs`. Use the
[revised identities](../reference/fixtures/T357/identity.tsv) and
[paired procedure](../../tools/differential/README.md). Keep the initial
and revised cases in separate work roots because their probed scripts
have the same IDs. The observer is tested for
[neutrality](../reference/fixtures/T357/neutrality.tsv) separately from
the candidate. Use the measured [edges](../reference/fixtures/T357/edges.tsv)
to check status and effects. The returned installer flag and both
radii agree at 667 and 742. A single removal tick can fall between
work samples. The two last samples in each window must agree with the
claimed state. Count interruption, fresh work, installation and removal
separately. Comparison keys include script tick, stage and occurrence,
with within-tick order retained across commands, work and callbacks.
Economy remains an independent diagnostic.

For the verified sim-91 comparison all four capped live trials agreed
on 1,844 states, 40 checks, 1,844 views, 21,804 entries and 1,852 markers.
Both pairs passed the ordinary-versus-probe check. Beyond the caps, 29
view rows and 326 entries differed. None passed strict full-tail equality.
This exercise covers one enhancement on one registered support commander.
