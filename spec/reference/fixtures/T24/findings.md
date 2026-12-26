# T24 carrier startup on Relay Plain

Creating UAA0310 alone at tick 5 added two more units in both clean readers. Switching the UAA0310 model to sim-7 changed both units' first public world positions. The carrier's sampled position, orientation, health and completion agreed throughout. The empty scene never read the carrier model and showed no differences. No trial issued a transport order or called a selector.

## What changed

The creation lane `u` agreed on the carrier and both additional units. In the army 0 projection, only the `e` lane changed. At every beat from 5 through each stop, its differing entries were 00000002, 00000003, 50000000 and 50000002. The last two are outside the unit family. The first check difference came at 50. The separate T20 stock result has a different duration and check pattern.

| Unit ID | Unit key | Public parent in both longer trials |
| --- | --- | --- |
| 00000001 | uaa0310 | self |
| 00000002 | zxa0003 | 50000002 |
| 00000003 | uaa0310ef | 00000002 |

The units already had those parents at tick 5. All three returned false for `IsUnitState('Attached')` at every sample. No transport attachment or release tick was observed. The two extra units occur when this scene creates the carrier. Those observations do not identify passengers or prove that either unit has a direct parent link to the carrier. No query followed a parent link beyond recording its public ID.

An initial observer formatted the public parent ID with `%d` and lost low bits. Its value 50000000 was incorrect. A repeat retained the decimal string unchanged and verified `1342177282`, hexadecimal `50000002`, in all 108 readings on both profiles and both headings. The corrected observer matched every clean state, check, view, and ordered entry through 260. The extended unit tables use these corrected readings. See `identity.tsv` for the separate script hashes.

At tick 5 the two new units had equal positions and identity orientations. Both briefly reported world zero on tick 6 in both readers. At tick 7 their coordinates again depended on the model. The carrier continued to gain altitude. Each unit's public measurements remained constant at ticks 200, 230, 240, 250 and 256 in each extended trial. The world measurements in `units.tsv` and `late-units.tsv` are public unit results. No asset or pose accessor supplied those figures.

## Method

Use the T11 binaries, T01 defaults, two local human seats with faction 1, seed 4165 and runner speed 10. Keep the Windows 10.0.26100.0 SDK UCRT build. Rename Relay Plain to `relay_carrier_<case>` and change its title to `Carrier <case>`. Keep its independent terrain and save. Initialize armies and put both commanders in fire state 1. At tick 5 in army 1 call `CreateUnit` with the listed coordinates and an XYZW quaternion around positive Y. Use sine and cosine of half the yaw rounded to ten significant digits. Leave the commanders in place and issue no further orders. In `empty` skip creation. The longer trials use the same cases and extend the stop.

Run one no-listener server per trial. Replay its recording in fresh readers at focus -1 and view 0. Only the substituted reader prepends the generated UAA0310 level-zero model over the same reference. Check the script, terrain, save and model reads. Verify the 5,334 T02 registration identifiers in order. Compare the reference live states and scheduled checks with the server. Compare all reader states, scheduled checks, projected views and ordered entries through the stop. Exclude shutdown tails.

Identify additional unit IDs from both clean `u` lanes before observing the same recordings with the public unit calls. Each observed reader matched its own clean peer on all four comparisons. The first 61 beats, both checks and all public measurements shared with the shorter run agreed in each extended repeat. The extended observer also recorded the public parent identifier. The shorter observer wrote `other` if the parent was neither self nor the carrier.

The no-carrier control and all carrier trials had seven warnings outside checksum reports and one traceback per process. No warning named this scene or its observer. No error line, script error, crash or missing scripted sample appeared. Mismatching readers added one checksum warning per reported mismatch.

## Calibration of generated proposals

Two further model substitutions used only the short zero-degree and 90-degree cases. The observer again matched each clean peer. The first proposal matched all sampled positions. Its unit updates first differed at beat 6 and its sampled orientations at tick 7. The second matched every sampled public unit field and all unit updates. Entry `e 50000000` still differed on each beat 5 through 60. In both proposals the first state difference was beat 5 and the first check difference was beat 50. No observation of that non-unit entity's position or orientation was made.

## Independent confirmation

The designer froze proposal 2 before the assessor created either held-out scene. The same bytes were used for the empty case, both headings, both longer runs, a held-out translation and a held-out heading. The empty control matched. Every carrier trial still differed in state at 5 and check at 50. The longer runs differed at all five checks after startup.

At zero and 90 degrees, all public unit samples and unit updates agreed. The same held at the translated zero-degree start. Only `e 50000000` differed on each beat from 5 through the stop in these five cases.

At the held-out heading, the two additional units' world Z coordinates were 70.6198883 on the reference and 70.6198807 on the proposal. These adjacent binary32 values differed in 36 of 57 public rows. That count covers both additional units at all sampled ticks except tick 6. All other public fields agreed, including orientation. All four original `e` entries differed on each beat from 5 through 60. This result fails the exact unit comparison. It also rules out complete state agreement for this proposal. These synthetic results make no claim about a stock map.

## Small coordinates and the third proposal

Three additional calibration cases placed the carrier at (12,16,12) with headings 0, 90 and 180 degrees. The half-turn input used XYZW (0,1,0,0). All sampled units were inside the field, apart from the previously observed return of zero on tick 6. Each trial had 725 ordered entries, compared with 836 at the first site. The clean sim-7 comparison still had the same four differing updates on every beat from 5 through 60.

The third proposal used these smaller-coordinate results for calibration. The designer froze its digest before two fresh tests at (32.125,16,41.75), with yaw 0 and 27 degrees. The assessor repeated the earlier cases as regression tests. The third proposal matched all 675 public samples and unit entries across the twelve cases, including the earlier held-out failure. The only differing entry in each carrier case remained `e 50000000` at every beat from 5 through the stop. Neither state nor native check agreement followed.

A fourth generated control changed the tested logical mount independently. On the two initial headings its comparison with the third proposal changed only `e 50000000` among ordered entries. All unit observations agreed. This control still differed from the reference in that entry. Separate combat and startup retest tables cover the fourth model.

## Evidence

The `late-` tables hold the 90-degree extended repeat. The other calibration tables hold the empty control, both headings and the zero-degree extended repeat.

* `scenes.tsv` contains inputs and SHA-256 identities. The runtime pins are those in T11.
* `readers.tsv` records exits, native mismatch counts, tail lengths and carrier data operations. The `obs` suffix marks an observer. The `sim` prefix means only the sim-7 carrier model changed.
* `comparisons.tsv` compares each clean reference with the single model substitution. A dash means no observed difference.
* `units.tsv` retains selected samples at tick 5 and later. World orientation uses WXYZ order. The parent field holds a hexadecimal ID or a relationship marker. Floating-point fields use nine significant digits.
* `samples.tsv` retains reference digests for early beats, scheduled checks and stops. All comparisons used the entire live prefix. A dash indicates no check or entry at that beat.
* The `probe1-` and `probe2-` tables identify the two proposals, compare each against the reference and retain selected public unit observations.
* The `hold-` tables cover the reserved translation and heading. The `candidate-` tables cover the frozen second proposal on all seven trials. `candidate-deltas.tsv` gives the first difference per lane or entity. View field 9 is the zero-based column for the `e` digest. `candidate-units.tsv` gives the first public difference for each affected unit. `candidate-units-check.tsv` counts all public position and orientation differences and every changed entry by ID.
* The `small-` and `reserve-` tables cover the additional calibration and independent trials. The `probe3-` and `probe4-` tables identify the later generated proposals. The `revised-` tables compare the frozen third proposal with the reference. Run `node --test facts.test.mjs` in this directory to verify the retained data without the installation.
