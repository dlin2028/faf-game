# T692 · Construction arm and landing emitters

Use the [two interventions](../../../changes/2027-01-01-release-controls.md)
with the [T691 recordings](../T691/README.md). Only change the two
identified UAL0301 actions. Verify each [input digest](source.tsv)
before measurement. Bindings use the generated model and its own
selectors. Numbered parents establish identity, including intermediate
slot 6. Do not import an original model, animation or script.

| Diagnostic input | Differing points | Heading or pitch | Declared source | Requests | Live runs matched |
| --- | ---: | ---: | ---: | ---: | ---: |
| sim-130 | 1,984 | 242 | 2 | 12 | 4/4 |
| Arm channels only | 0 | 0 | 0 | 4 | 4/4 |
| Arm and landing channels | 0 | 0 | 0 | 0 | 4/4 |

A point counts once if its position, direction or both differ.
[First differences](first.tsv) group by operation, selector or slot
and request kind. The 242 clock rows differ only in heading or pitch.
Elapsed seconds, duration, fraction and displayed rate agree. The
first such change is at start on 256 for the early case. Distinguish
these controller observations from the [live comparisons](arms.tsv).
No measured live state was recovered by either intervention.

## Build each diagnostic

Join [inputs](inputs.tsv) and [component values](values.tsv) by
unit, group and slot. Interpret each eight-digit hexadecimal word as
a binary32 bit pattern. Repeat a single value across all frames.
Otherwise require exactly one value per frame and preserve the signs
of zeros. For the track check, interleave XYZ then WXYZ for each frame
and hash the little-endian bytes. Validate the parent, scaled model
identity, duration, frame count and any existing channel's digest
before changing a binding. Values are local in model units. Do not
apply the unit scale to them a second time.

For arm, append slots 6, 11 and 13 in that order to each generated
action. For full, also replace the six indicated leg channels in
group 83 in their prior positions. Preserve all unrelated controls.
Repack with the independent writer, decode the result and verify
[layers.tsv](layers.tsv). Its fileSHA256 covers the JSON list of
path, byte count and digest triples in layer order. Repeat each
recording using those two paths in the candidate's diagnostic layer
and confirm a single load of each. Preserve [late differences](tails.tsv)
after beat 380. The [advancing test](../T694/README.md) checks the
same inputs at three additional call times.
