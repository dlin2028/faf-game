# T666 · Isolating target position and leg orientation

Reproduce the [placement controls](../../../changes/2027-01-01-passenger-placement.md)
on the installed sim-127 manifest. Use [T663](../T663/README.md),
[T664](../T664/README.md), [T665](../T665/README.md) and
[T668](../T668/README.md) in that order. The 28 primary cases include
14 ordinary controls. Three additional reads keep prior attempts and
replicates separate. Compare [actual loads](loads.tsv), [consumer
coverage](coverage.tsv) and [operations](observations.tsv).

| Trial | Changed action inputs | T663 live matches | Unequal T663 markers |
| --- | --- | ---: | ---: |
| base | Unchanged sim-127 | 0 | 4,736 |
| other | Missing arm or head | 0 | 4,010 |
| legs | Both upper legs | 8 | 1,772 |
| unfold | Upper legs and arm or head on release only | 8 | 1,538 |
| both | Upper legs plus arm or head | 8 | 1,046 |
| stance | Also downstream motion on release | 8 | 0 |
| full | Also downstream motion on fold | 8 | 0 |

Check [the exact trial files](layers.tsv) and [all trial results](arms.tsv).
The release-only change is sufficient for the live failures in T663. The combined upper-body and hip changes leave only direction
differences in this set. T668 distinguishes the two final trials.
All primary cases together have 1,894 unequal states and views, 32
unequal checks, 2,614 unequal entries and 20,168 unequal markers on
sim-127. The full intervention has zero in all five comparisons.
No primary case on the baseline or full intervention passes the
stricter end-of-output check. One stance run matches strictly.

Use [model and clip identities](source.tsv), [the input index](inputs.tsv)
and [local functional values](values.tsv) to repeat the four affected
actions. Each column contains exact binary32 words in frame order or
one word for an invariant value. Hash each channel as little-endian
XYZ WXYZ tuples in frame order. Preserve the omitted track, input
ordering, scale and rest checks in the specification. The [first
differences](first.tsv) include the target, body pose, controller time
and the exact changed event per stage.
