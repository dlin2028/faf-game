# T21 calibration results

Each of the four isolated sim-5 substitutions changed both child updates at beat 5, the first beat on which the buildings existed. The changes persisted through beat 60. Each substitution changed 56 of 61 states, 56 of 61 army 0 packets, 112 of 553 view entries and the scheduled check at beat 50. The startup check agreed. Every changed entry was an entity update for one of the two children. Creation records and all other entry keys and values agreed.

## Scene

Use T11's Relay Plain preparation and two synthetic human seats with faction 1, seed 4165 and no AI or human orders. For each unit in [pins.tsv](pins.tsv), set the scenario name to `relay_civic_` followed by the unit ID. Copy the authored Relay Plain terrain and save unchanged into the corresponding version 0001 folder. In the Relay Plain scenario file replace every `relay_plain` with that scenario name. Replace the first `Relay Plain` with `Civic ` followed by the unit ID. Use the same T11 match serialization with this new scenario file. The map has flat ground at 16 with no water. The commanders stay at the two original starts on this independent field.

Use [driver.lua](driver.lua) with the value of `local id` replaced by the unit ID. Preserve LF endings. In each trial the script creates two units in the first army at tick 5, far from one another and from the commanders. Both rotate in place at ticks 22 and 40. The positions and six requested headings are synthetic inputs. The buildings create their own children. No extra child or test weapon is present.

The assessor stopped the listener-free server at beat 60 at speed 10. Reuse the scene's recording in fresh readers with focus minus one and army 0 view diagnostics. Preserve the native check interval. Use the T02 registry order and verify the private terrain and script operations. The two clean readers use the reference and a single substitution respectively. The substitution prepends one generated file at `/units/<id>/<id>_lod0.scm` to the private reference mounts. Verify the data read on that file. Neither observer changes any game rule.

## Reading the results

[Runs](runs.tsv) identifies the reader, recording, script and isolated input. Each of the four live recordings produced 61 states, checks at 0 and 50, and an explicit forced stop. The clean reference readers reproduced the live states and checks. All readers matched all 5,334 registration positions. The eight reference readers exited 0. The eight readers with a substitution each exited 1 with a single native mismatch. No reader reported a crash. Exclude shutdown records after beat 60. The total number of view packets at shutdown can vary even for otherwise equal samples.

[Comparisons](comparisons.tsv) compares the clean `reference` and `generated` runs, then each against its own observed replay, `sample` and `sampledmodel`. A dash in a first-difference field means all samples matched through 60. [Samples](samples.tsv) gives the unfocused state, scheduled checks and the two army 0 child update digests for each reference beat. A dash denotes no scheduled check or no update for that child.

The clean views reported two entity creations at beat 5, IDs `50000000` and `50000001` in hexadecimal, and two new unit IDs `00000001` and `00000002`. Each child has one update on every beat from 5 through 60. For the observed script, set `local observe` to true and replace `FIRST_CHILD` and `SECOND_CHILD` with the decimal ID strings `1342177280` and `1342177281`. The observer calls `GetEntityById` only on those witnessed children. It verifies each parent with `GetParent` and calls only the child's ordinary `GetPosition()` and `GetOrientation()` for the measurements. No model slot is queried. All observed replays retained every corresponding clean state, check, view and entry in the live interval.

[Child measurements](children.tsv) pairs each requested input with that child's public world position and quaternion. The input uses x, y, z, w order. Child output uses w, x, y, z order. Decimal output uses nine significant digits for binary32. The selector column identifies the known T02 contract. The provider label `sim-5` denotes a single generated building file in this test. Each child has two samples per requested heading. The first follows creation or rotation by two ticks. The second is a later stationary sample. Both readings agreed for every pair.

For example, at tick 7 the first `urc1401` child had world position (18, 16, 20.3171997). After the first rotation its position at tick 24 was (18.3171997, 16, 20). For the same two requests the generated model's child stayed at (18, 16, 20). The first `uec1401` and `uac1401` children had the same position as their corresponding generated controls at tick 7 but different orientation. Use the full recorded precision when comparing the public values.

## Scale check

The independent provider needs the effective scale used by the `urc1401` actor. In two additional replays the script logged only the computed `first:GetBlueprint().Display.UniformScale` immediately before the disabled observer block. Both reported 0.100000001 and preserved every state, check, view and entry of their corresponding clean run through 60. [Scale receipts](scale.tsv) identify the script and recording. This is a runtime setting. The test supplies no source model coordinates or hierarchy.

These inputs are calibration cases for the independent design. A candidate still needs a separate position and heading test, the T20 control cases and complete match comparisons.
