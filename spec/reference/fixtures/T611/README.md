# T611 · Opening and activation

Generate `activeEffects` with the [paired runner](../../../../tools/differential/README.md).
Use the [specified firing and construction sequence](../../../changes/2026-12-31-active-effects.md),
[recording identities](reference.tsv) and sim-119 input pins.
The [bind and motion requirements](controls.tsv) identify each
contributing local frame. [Channels](channels.tsv) supply signed
binary32 constants or per-frame values. The [measured stages](stages.tsv)
and [clocks](phase.tsv) distinguish polls, holds and movement.

All [four arms](arms.tsv) retain agreement on live states, checks,
views, ordered entries and the 141 observed helper draws. The ordinary
run per arm has 310 exact markers. The original probe first differs at
tick 5 on socket X. Of 2,353 differing markers, 35 are point readings
and 2,318 are poll readings. Each of the two independent rest model
experiments leaves 1,948 differing markers. Their first is on socket
Y at tick 11. The two models with the measured moving parents recover
all 6,163 probe markers, including the 3,828 independent polls.

Check the [actual reads](loads.tsv) of opening 262 and activation 265
in both recordings. The [stage totals](aligned.tsv) include 38
selections, 74 parent readings and 14 named lookups. The 140 additional
requests establish no socket coordinate or successful shot. Keep
post-limit rows outside the live result. Run
`node --test tests/differential-land-effects.test.mjs tests/paired-boarding-effects.test.mjs`.
