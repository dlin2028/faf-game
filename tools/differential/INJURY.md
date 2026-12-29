# T333 | Targeted injury and destruction

Use the T305 flat field with seed 9821. One to eight ground actors from
T306 occupy fixed cells at X 64,104,144,184 and Z 84,124, one per cell.
Place on army 1 at tick 5, hold fire, keep the two commanders on hold.
Army 2's commander is the damage source. There is no area damage input.
Observe each actor before its first hit to detect collateral damage.

Labels and integer inputs are passed to injury({actors,probe,field,start,
span,stride,cap}). Each actor has a unit ID, an ordered root-to-terminal
slot route and an optional case-sensitive terminal selector. Reject
unsupported fields, invalid IDs, duplicate slots, missing root, empty
groups, more than eight cells, invalid time order and insufficient time
for the post-hit sample. The first group uses UEL0106, URL0107, UEB1101,
URB3101. The second uses XSL0101, UAL0105, UAB1101, UEB2101.

At start plus zero-based index times stride issue direct Normal damage
equal to 60 percent of maximum HP rounded down, with a minimum of 1.
At the same offset plus span issue current HP plus one. Neither operation
overrides health, shield, armor or the normal destruction path.
Keep nominal intent separate from observed outcome. Check damage calls
and same-tick HP and dead status, following tick HP, first disappearance
and the final count of live units and reclaimables in an eight-unit box
around each site. Immediate destruction, an intact shield and survival
are separate possible outcomes. A skipped call is not a hit.

Diagnostic runs observe every actor while the native object exists.
Measure effect lifecycle callbacks, position queries with selectors,
HP, work, death state, body XYZ and WXYZ, available death playback clock,
and route points with forward vectors. Preserve argument order and native
returns. Keep direct consumer queries distinct from scheduled probes.
Use 17 significant digits and distinguish script tick from state number.

Compare common events and all four T305 streams between ordinary and
observed scripts, then replay each against installed sim-90. Report
coverage by actor, including unobserved cases, surviving sites, unscored
tails and missing evidence. This is an independent capped lab.

## Regenerate the roster

Use the [T334 measurements](../../spec/reference/fixtures/T334/method.md)
to reproduce the sim-90 selection. Use a new root for each plan and
keep the same pin across the five windows.

```powershell
$tool = 'tools/differential/main.mjs'
$kit = 'out/sim-90'
$pin = '076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1'
$bin = '.tools-build/src'
node $tool plan --family injury --out C:/lab/injury-pilot
node $tool plan --family injury --kit $kit --pin $pin --seed 3840 --out C:/lab/injury-all
node $tool plan --family injury --kit $kit --pin $pin --seed 3840 --offset 0 --batches 2 --out C:/lab/injury-a
node --test tests/differential-injury.test.mjs
```

The full plan and the windows have the same case IDs and script
hashes. Run one granularity per work root. Inspect `selection.json`
for actor eligibility, priority, first ancestor, complete parent route
and assigned group. Missing model data stays visible as a deferral.
The case seed changes order and relative timing. It leaves the
in-game random seed and scenario untouched.

Follow the [reference procedure](README.md#reference-reviewer).
Only specification reviewers perform that step. The candidate uses
an existing screened handoff. With the pilot and window A prepared
in separate work roots, run the following from the repository root.

```powershell
$common = @('--kit',$kit,'--pin',$pin)
node $tool run @common --bin $bin --work C:/lab/reference-pilot --cases C:/lab/injury-pilot --out C:/lab/run-pilot
node $tool run @common --bin $bin --work C:/lab/reference-a --cases C:/lab/injury-a --out C:/lab/run-a
node $tool compare @common --work C:/lab/reference-pilot --work C:/lab/reference-a --out C:/lab/paired C:/lab/run-pilot C:/lab/run-a
```

For additional windows give one `--work` per completed directory in
the same order. To rebuild the combined result put the seven T329
batches first and then the pilot and A through E. Check
`report.json` for first unequal rows and live comparisons, and
`coverage.json` for mechanic totals. Keep any failed attempt or
untested ID visible. Ordinary and observed scripts may yield equal
recording hashes. Always compare both script and recording identities.
