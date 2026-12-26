# L23 · Distinguish startup faults in the isolated stock reader

## Decision

Determine whether an earlier missing engine facility prevents the historical stock startup sequence from reaching AI setup. Keep the [L22 reader](../L22/README.md) as the original control. Only the operator may run the separately authorized stock experiment. Create and test these variants using public source, L22 integration sources, screened observations and independent synthetic probes only. Never open original data, private traces or a recording during development.

The operator observed successful stock header decoding to byte 2,025, 600 frames and states 0 through 585 in L22. Beat zero agreed independently. The following eleven stored checks differed. The three reported faults, in order, were a missing `GetPreference` in user initialization, an unrecognized `d3d_textures` prefetch type in simulation initialization, then a missing `ExecutePlan` in AI startup. That order is a lead. A changed fault sequence alone does not establish which script paths ran.

## Controls

| Arm | Sole addition to the preceding arm | Falsifiable prediction |
| --- | --- | --- |
| B | Unchanged L22 executable, pinned recipe, recording, stock input manifest, isolated profile and CLI. | The operator's screened result is the baseline. Retain each original failure and comparison. |
| R | Register the actual resource type through the engine's existing factory and normal headless mechanism, if one exists. | The same prefetch operation can resolve its real type. If it instead fails on a later resource or facility, report the first such limit. The earlier preference failure should remain observable. |
| RP | If supported, add the real read-only preference binding to R with an isolated, empty preference store. | The original missing-global error should disappear. Record any resulting different error. If the AI failure remains, neither addition is sufficient for this run. |

Use a separately identified executable per arm with no in-band switch. No release remapping, tolerance, version substitutions, alternate input, new mounts, service access, graphical device, command suppression, invented resource implementation, Lua error suppression, constant-return binding, fake result or change to the simulation. When a mechanism requires an unavailable subsystem or unsafe profile access, record the unresolved dependency and stop that variant. Never modify `ExecutePlan`, game scripts, data, AI, resource lists, recording contents or checksums. The reader may only use native facilities that actually exist at the pinned source revision.

## Admission and observation

Use every L22 preflight, postflight, executable and root-manifest check. Maintain the local read locks, strict CLI, pre-mount denials, 586 ordered-packet bound, two-minute engine limit and independent three-minute watchdog. Require separate fresh directories and explicit binary hashes. Verify the preference mechanism cannot acquire an ordinary user profile. Continue to honor both ordinary reader refusals and the exact historical producer. Keep the loader, command authority, native checks, warnings, event handling, errors, disk trace, registry, observed states, sync, lanes, result and process status. Read no arbitrary inputs. Keep private captures with the operator.

Compare each adjacent pair using the same screened fields. Track whether the targeted operation was reached, whether its real handler was installed, any remaining original error and its order, newly observed failure categories, registry and access differences, AI setup evidence, state counts, first divergent state between reader arms, event and result observations and all twelve independent same-beat comparisons against the recording. Keep the native mismatch count separate from the independent check at zero. A missing message or a different result alone does not prove success. A changed reader state cannot establish agreement with the historical producer without independent evidence. Report every negative outcome.

## Verification

Trace the normal desktop initialization and actual headless provider before choosing each addition. Pin source and object selection. Keep all build artifacts separate. Run the L22 synthetic negative suite for each built arm and test any new behavior with isolated, data-free observations when possible. Never relax input authentication to reach a branch during synthetic testing. Build with one low-priority tool at a time, only with more than 2,000 MiB of free commit and sufficient free physical memory. If those resources are unavailable, preserve the source and build command for the operator.
