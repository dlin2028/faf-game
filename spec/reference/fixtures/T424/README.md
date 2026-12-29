# T424 · A medium passenger lost over water

Follow the [trial specification](../../../changes/2026-12-29-static-carriage.md)
for the setup. The pilot covers zero and one prior scout loss. The scouts
directory covers two through twelve. Each count has an ordinary recording and
a separate probe. Each pair agrees on live states, checks, views and ordered
entries through beat 500. See `through-cap.tsv` for the boundary.

| Reader | Live streams matched | Ordered observations matched |
| --- | ---: | ---: |
| Installed sim-96 | 26/26 | 13/26 |
| Slot 8 intervention, pilot only | 4/4 | 2/4 |
| Nine-point intervention | 26/26 | 26/26 |

All 13 sim-96 probe runs first differ at tick 5 on slot 2 X. The ordinary
arms never requested that observation. Each full set compares 13,026 live
states, 286 scheduled checks and 131,740 entries. Both full sets have 171
different view rows and 360 different entries after the boundary. None
passes the strict comparison including tails.

To check the point inputs, follow each selected numeric slot to its parents
in `static-paths.tsv`. The 52 timer selections cover all 12 slots.
Forty-two are above water and ten at or below the surface. Thirteen more
selections come from other calls. `static-direct.tsv` includes the parents
for 148 point observations. `static-timing.tsv` compares the preceding and
current bodies during boarding. The preceding body predicts script ticks
33–40, with the current body again at 41. This timing applies to this trial.
A composed world rotation is a prediction when the probe read only XYZ and
forward.

Use `native.tsv` to bind generated scripts to recordings and `receipts.tsv`
to verify each screened handoff. `sim-96.tsv` keeps all trials and diagnostic
layers separate. Join the layer digest to `layers.tsv` to identify the
changed model. The controlled loss exposes an observation error. It does
not establish a live desync in this scenario or a complete S51 recovery.
