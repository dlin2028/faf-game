# T687 · Folded leg paths

Apply the [test procedure](../../../changes/2027-01-01-support-controls.md)
to the [pickup recordings](../T685/README.md). Compare the unmodified
sim-129 installation and [three diagnostic replacements](layers.tsv).
All sixteen [playbacks](arms.tsv) agree on live state and computed
checks. None agrees strictly through [shutdown](tails.tsv).

| Applied correction | Early unequal points | Delayed unequal points |
| --- | ---: | ---: |
| None | 608 | 720 |
| Thighs only | 456 | 540 |
| Both leg chains | 0 | 0 |
| Both legs and head | 0 | 0 |

The [first differences](first.tsv) begin on slots 1 and 2, then
propagate through the knees and feet. In the [offline check](fit.tsv),
correcting each joint pair in turn removes 332 differing readings.
Once their parents agree, every child still needs a local correction.
Use [these eight tracks](inputs.tsv) with the [measured values](values.tsv).
Check the [action and model](source.tsv) before applying any changes.

The [head channel](head-inputs.tsv) has [constant values](head-values.tsv).
Omission changes its local result in 166 frames. Its [world readings](../T685/head.tsv)
still agree in all 329 samples. The native leg-only intervention also
matches all five births, including the held head goal. Leave the head
unchanged. This finding covers the observed bodies, clocks and queries.
The seven [presets](members.tsv) share the input but have no separate
playback here.
