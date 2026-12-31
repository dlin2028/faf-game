# T577 · Station pod damage controls

Generate `podBands`, `podRepeat` and `podAirborne` with the
[paired runner](../../../../tools/differential/README.md). Use
[T572](../../../changes/2026-12-31-pod-damage.md),
[T575](../../../changes/2026-12-31-pod-repeat.md) and
[T576](../../../changes/2026-12-31-pod-airborne.md) respectively.
Use each private recording on sim-115 with no overrides, then on
the [two cumulative diagnostic layers](../../../changes/2026-12-31-pod-emitters.md).
The six tables follow the [T573 convention](../T573/README.md#tables).

| Profile | Initial pod | Replacement | Further replacement | Total |
| --- | ---: | ---: | ---: | ---: |
| base | 0 | 2 | 6 | 8 |
| engine | 0 | 1 | 2 | 3 |
| exhaust | 0 | 0 | 0 | 0 |

The first difference occurs at tick 373 when the second pod selects
slot 5. Its parent at slot 1 differs on X. Correcting 1 removes three
ancestor and two direct selections. The three remaining selected
exhaust readings need slot 5 under 1. All four first differences
are in [first.tsv](first.tsv). Neither slot 3 nor 6 was selected.
A detached fourth pod in the air provides no additional selection.

Each profile covers 5,406 live states, 114 scheduled and stored checks,
63,964 ordered entries and 42,356 events. All three ordinary jobs
already matched on sim-115. The shared startup diagnostic remains.
Post-cap view and entry tails differ. No strict match, broad symmetry
or recovered ordinary desync is claimed.
