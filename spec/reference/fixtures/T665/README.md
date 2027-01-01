# T665 · Sustained funding and active beam

Use `sustained` with [the sustained funding specification](../../../changes/2027-01-01-sustained-landing.md).
The shooter receives 28 grants and has the microwave enhancement by
tick 17. The four probes observe 160 hits, 16 projectile births and
169 damage callbacks. All 1,005 target queries resolve uniquely.
Reconstruct [events](events.tsv) with the shared [T663](../T663/README.md)
frame tables.

The early beam takes a torso at 258. The two early pairs retain state
agreement with sim-127 despite slot differences. In the late case the
beam selects XSL0001 hip 4 or UEL0001 hip 2 at 306. Both probes and
both ordinary controls first differ at that beat. This leaves 180
unequal states, views and entries while every computed check agrees.
Observe the [first unequal operation](../T666/first.tsv) and the
[matched interventions](../T666/arms.tsv).

The original UEL0001 early probe omits reports at 300 and 350.
The [additional pair](additional.tsv) agrees through its live limits
and includes both reports. Keep the original omission visible in
[the 62 stored values](checks.tsv). The [report positions](repeat-report-positions.tsv)
and [advance counts](repeat-advances.tsv) show what was recorded.
Neither missing report explains the late disagreement.
