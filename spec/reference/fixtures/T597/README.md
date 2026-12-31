# T597 · Why the scheduled checks missed a projectile

The [T594 inputs](../T594/README.md) expose a four-tick difference
entirely between checks 650 and 700. Both ordinary and instrumented
readers first diverge at 656. [Entity 10100027](streams.tsv) in
hexadecimal is the projectile created at that tick. Its target Y
differs by one binary32 step. The initial position and recorded
zero velocity agree. All four orientation words differ. Each
affected arm disagrees on four states, views and ordered entries
at 656 through 659 and agrees again at 660.

Apply the [test procedure](../../../changes/2026-12-31-projectile-target.md)
using the [screened bindings](265-inputs.tsv) and
[local simulation controls](265-values.tsv) without changing
the model or the clock. Rebuild the [three diagnostic actions](files.tsv)
over sim-117. Each arm reads the expected action once.

| Reader | Added slots | Live state differences per arm | Unequal markers on the probe |
| --- | --- | ---: | ---: |
| Installed sim-117 | None | 4 | 38 |
| Right | 27 | 4 | 9 |
| Exhaust | 33 | 0 | 29 |
| Both | 27, 33 | 0 | 0 |

[Marker differences](differences.tsv) use one-based positions.
The first point direction differs at 642 on 27. Its two unequal
target heights at 661 and 667 are polls. They affect no observed
launch. Only the omission of 33 reproduces the four-state gap,
including on the recording without probes.

With both changes the two [comparisons](exercises.tsv) match
1,402 states and views, 30 checks and all 30 stored reports,
111,766 ordered entries and 6,215 markers. Six unequal views
and 502 unequal entries remain after the cap. Neither arm has
a strict pass. No outcome or public match is established.
