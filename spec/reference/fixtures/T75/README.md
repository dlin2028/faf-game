# Two gameplay attachments on the creation field

[Candidate selection](design.md) · [Recipes](recipes.md) · [Findings](findings.md)

## Scope

[T74](../T74/controls.md) identifies two independent inputs affecting the earliest state on the final4 recording. The two changed units and one disabled collision beam each have an entity update at beats 5 and 50. The unchanged commands, unit updates and registry are controls. This experiment asks which observable **gameplay effects** a new design must preserve.

Do not read any mesh, clip, bind pose, geometry, material or joint transform from an original installation. Keep the original data read-only in the assessor's private reference configuration. Use the public simulation API on only the three live objects and their directly observed parents. Keep the generated artwork independent. Do not publish private scripts, command streams or observer logs from the original game.

## Measurements

Use the same map, recording, focus, fresh private working directories, profiles, observations, input checks and end conditions as T74. Append a minimal read-only observation to the independent creation script after its creation loop. Check the game tick at 5 and 50. Use the decimal string returned by `GetEntityId()` without round-tripping through a Lua number.

1. Resolve the three known IDs, their observed parents and the unit creating the disabled beam. For the factory pair, verify the shared carrier by following the non-self parent if present. Record missing or detached values. A family prefix alone does not identify an object.
2. For the affected gameplay entities only, record `GetPosition()` in world units and `GetOrientation()` in WXYZ order. Print each single-precision result with nine significant decimal digits. Keep the parent unit's public position and heading as a control. Treat any script fault or change to a clean state, view, entry or simulation check as an invalid measurement. Compare the reference and authored versions on the same input. This does not authorize enumerating model transforms.
3. Change only independent design parameters that affect a measured attachment. Use a fresh authored candidate and the same fixed inputs to verify the responses. Preserve all supplied FAF assets, animation durations, public selector indices, command bytes and normal checks. Compare original art geometry and the generated motion records before and after the change. Record all differences, including any visible side effects that need review.
4. Validate each design separately using the T74 controls. Test the combination including all remaining generated inputs. Require all 61 states, both checks, the actual two stored reports, the complete per-entry comparison through tick 60 and matching shutdown samples before claiming this bounded case. Preserve any startup warnings on both sides. Recheck all four distinct T06 waves with the new design before counting wider coverage. A bounded creation fixture supplies no multiplayer victory or public service evidence.

These observations constrain behavior on an authored input. They supply no general recipe for the missing maps or untested units. Any broader claim requires new independent evidence.
