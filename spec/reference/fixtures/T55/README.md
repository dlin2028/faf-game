# T55 · Construction after a walk with a sprung waist

Test whether vertical motion on URL0001's base changes helper updates at birth while preserving build timing. T38 changed the torso and T39 changed the leg motion. Both left the base fixed. The model alone still changes beam updates. A change in helper updates alone cannot resolve T04.

The [authored contact checks](results.md) and [four native tests](native-findings.md) are complete. Both proposed clips fail the adoption criterion. Keep G0.

## Basis

The T04 selector observations in `model-queries.tsv` rows 196, 206 to 208, and 221 distinguish the beam on slot 7, the builder reference on slot 0, and a position query on slot 0. The builder takes aim from its prior reference. A position query reads the current composite. These calls establish a testable distinction. They do not identify the code that creates a helper.

See `scfa-re/src/moho/ai/CBuilderArmManipulator.cpp` lines 227 to 239 and 290 to 310, `sim/SimLuaFunctions.cpp` lines 2421 to 2428, and `unit/core/UnitMotionTick.cpp` lines 302 to 341. The build task waits for aim in `unit/tasks/CUnitMobileBuildTask.cpp` lines 513 to 534. The beam attachment uses the parent slot in `entity/CollisionBeamEntityLuaFunctionThunks.cpp` lines 143 to 152.

## Frozen design

Use the generated F8 level-zero model and the T38 G3 recipe. Regenerate G0 and G3 from the independent generator and check both identities against T38. Keep the usual local translation and scalar-first quaternion. Encode 21 frames over two seconds. Use the same track order in both arms.

1. **A, fixed waist.** Start with G3's six walking links and corrected torso. Append the generated slot-0 track, then every missing direct child in slot order. Hold those added channels at their F8 local rest values. This isolates the effect of extra bindings against G3.
2. **B, sprung waist.** Keep every rotation. Let `t = frame / 20`, `H = rig.dims[1]`, and `L = 0.009 H (1 - cos(4πt))`. This is the authored torso lift. Use half its excursion around the same mean, `v = (0, (0.009 H + L) / 2, 0)`. Add `R v` to the local base translation, where `R` is the F8 base rotation. Subtract `v` from each direct child's local translation. Leave deeper links unchanged. Round each output component once to binary32.

The waist block in `generators/model/mobile.mjs` line 161 rides the base. A child at offset `p` retains its location in real arithmetic because `Rv + R(p - v) = Rp`. Bind the named base track. Keep the 28-byte section prefix unchanged. See `animation/CAnimationManipulator.cpp` lines 305 to 314 and 1688 to 1705. Masks, native rounding, and other manipulators remain independent checks.

Only emit `units/url0001/url0001_awalk02.sca` in each private arm. Use the 24-slot model. T04 reads level zero and checks existence of level one. The latter has 17 slots and cannot bind every added track. Limit this trial to level zero.

## Verify the files before playback

Check both serialized clips independently for timing, names, order, count, finite values, quaternion length, sign continuity, and loop closure. Verify bitwise agreement of all rotation components with G3 or the generated rest rotations. Verify the commanded displacement, the sign of the pitch contribution, and compensation of every direct child.

Compose the animated root before the hips. Check both footprint chains on every key with the bounds from `tests/models.test.mjs` lines 828 to 847. Normalize heights by the corresponding rest hip height. Each side must dip below zero but stay above −0.003, reach above 0.12, and return to its initial height. At least one foot must contact the ground at each key. Require sole pitch below 0.00002 radians in magnitude at the keys.

Subdivide each interval into 32 parts. Compare all non-root positions with G3 within 0.00002 model units on each axis. Require identical orientation inputs throughout. Report the largest displacement, sole pitch, and unsupported samples separately between keys. Detect any support lost against G3. Sampling does not prove continuous contact or describe native controller output. Keep corruption controls for timing, bindings, base motion, orientation, compensation, and contact.

## Reproduce the portable checks

Run from the nested project directory that contains `generators` and `spec`, with Node.js 24. The first two commands generate only in memory.

```powershell
node spec/reference/fixtures/T55/author.mjs
node --test spec/reference/fixtures/T55/contact.test.mjs
```

For the private artifacts, run both commands below. The writer refuses to replace a differing clip. The test reads the emitted files, compares each with a fresh generation and checks [both frozen identities](variants.tsv).

```powershell
node spec/reference/fixtures/T55/author.mjs --emit
node spec/reference/fixtures/T55/contact.test.mjs --files
```

The only outputs are `out/diagnostics/t55/A/units/url0001/url0001_awalk02.sca` and the corresponding clip under `B`. The scripts require no installed game, native tool, or earlier clip file. See [the portable results](results.md) for the interpolation check and its limits.

## Later native protocol

Use a separate assessor for native work. Freeze both private clip identities before any playback. Follow T30's clean, army and supplemental passes at focus −1 and packet army 0. Preserve all 5,334 registry entries, the reader, the map, commands, rules, and scripts. Confirm actual F8 and selected walk reads. Preserve errors, missing samples and unconsumed inputs. Require clean and observed state, check, view, and ordered entry streams to agree within each condition.

1. Use the existing T39 input identities for `travel` and then `auditfour`, through 560 inclusive. Compare against the unchanged control, F8 alone, G0 and G3 on F8. Retain the T38 G1 and G2 and T39 G4 negative results. Verify any saved arm before reuse.
2. Reuse T39's existing `short` and `long` inputs through 620 as controls only. Preserve their original schedules. Include G3 on these inputs, which T39 did not measure. Never change live game timing.
3. Compare A against G3 and B against A directly. Separately count restored, newly failed, persistently failed, changed, and absent entries against the unchanged control. Separate helper births and first observations, later helper updates, beam, other units, activity, economy, focus, creation beats, states, and scheduled checks. Export no positions, motion, private paths, raw recordings, hidden state, or source assets.
4. If the first helper updates change while timing holds, report sensitivity to this design. A changed beam with unchanged helpers rejects this intervention. If neither changes, activation remains uncertain. A changed failure is still a failure.
5. Keep G0 unless the proposal preserves every exact state and check and reduces discrepancies on both travel inputs under T38's criterion. Preserve stationary matches. If qualified, repeat T36's six faction 3 cases and T03 separately and integrated. Identify any changed T04 units by public creation ID. Compare the full T25 matrix before adoption. Require all live T04 states and checks through 550 for `matrix-ai-techcheat`.
