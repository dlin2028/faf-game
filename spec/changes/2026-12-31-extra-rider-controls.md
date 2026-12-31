# T542 · Additional rider transforms for sim-113

Build from sim-112 and the [T540 measurements](2026-12-31-rider-gaps.md).
The activation error on XRL0302 is independent evidence. Its earliest
rest discrepancy predates both loading and that error. The other
three riders first differ after their death animation starts.
Use the engine's native controllers. Keep originals, scripts, geometry,
timing and all unaffected inputs outside this change.

## Local inputs

Join [bindings](../reference/fixtures/T540/bindings.tsv) and
[69 measured local paths](../reference/fixtures/T540/inputs.tsv)
through action group and numeric slot. Reuse the
[68 distinct signed sequences](../reference/fixtures/T540/values.tsv)
by digest. Apply the [local sample rule](2026-12-31-rider-controls.md).
Require the original scale, parent and selector in the independent
model and check every frame, including sign. No new exception to
the signed rotation check is needed.

| Group | Replace in place | Append in numeric order |
| ---: | --- | --- |
| 335 | 2–9 | none |
| 336 | 1–9 | none |
| 337 | 0 | 1–14, 16–17 |
| 338 | 0 | 1–14, 16–17 |
| 339 | none | 3–14, 17 |
| 407 | none | 4, 8 |
| 433 | none | 1–3 |

For XRL0302 restore unscaled local rest XYZ and WXYZ on 3–9.
Only translation changes at 6–9. The rest at 2 already matches.
Preserve parents 1 for slots 2–5 and 2–5 respectively for 6–9.
Recompute the accumulated rest and inverse bind of each affected
point. Use the existing independent artwork. Keep socket 10, the
root and 1 intact in the model. The fold at time 2 changes to a zero-phase hold
at tick 256. Do not remove it. The root still contributes.
After applying rest and fold, 108 readings remain unequal on slots
1–9 at ticks 16 through 27. The movement action 336 is loaded.
Restore those nine local channels. Keep its root track, duration
word 406aaaab and 111 frames, and leave slot 10 unbound in 336.
Verify the interval with and without this motion.
Keep 406, 408 and 409 byte-identical.

Evaluate animation with the unchanged clock and interpolation,
relative to rest, including signed travel, pauses and fractional
phases. Use the model scale for translation. Apply the active
pitch contribution before parent composition. Treat the
[controller fits](../reference/fixtures/T540/stages.tsv) as
reconstructions checked against position and forward readings.
Never write sampled world coordinates or inferred pitch into
the provider.

## Acceptance for this change

Compare rest alone, fold alone and both for XRL0302. Check the
first position, timer reads, marker order and reproduced activation
fault in the isolated procedure. For healthy reference pairs,
compare the full layer, then the installed edition without overrides.
Include the two additional selections separately, retain the exact
406 case and rematch earlier 408. Require matching live states,
scheduled checks, view packets, entries, events and terminal outcomes.
Account for shutdown tails and missing source reports separately.
No clean coverage credit for a quarantined pair. Verify both builds,
the paired suite, T114, T03, T04, T07, transport, combat and longer
AI regressions. Keep the predecessor and the selected Player.
