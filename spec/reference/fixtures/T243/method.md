# T243 · Strategic missile interception

Follow the [T237 procedure](../T237/method.md) with seed
9821 through beat 360. Place the actors at script tick 5.
Test the four 4302 defenses separately at (196,16,98)
against UEB2305 at (36,16,98). At tick 7 supply one
tactical round to the defense and one strategic round to
the attacker. Order a strike on (196,16,94). The missile
appears at 35. Each defense fires once at 146 with its
opening action held at the last frame.

Separately put XSB2401 at (112,16,48) opposite UEB1301
at (112,16,176). Grant one strategic round and order a
strike on that point at 207. The order at 7 in an earlier
control caused an effect cleanup warning. Preserve the
delayed input here. The shot at 258 targets Y 16 and the
next observation reads Y 12.

Do not count a numeric death declaration as a launch from
slot zero. Separate diagnostics on XSB2401 and XAB1401
saw an entity-relative request at owner anchor −2 with
zero offset. Those diagnostics are outside the five tests.

Check [admission](admissions.tsv) and [file reads](access.tsv).
Use the [firing rules](../../../changes/2026-12-28-defenses-and-artillery.md)
and [controllers](controllers.tsv) for the [launches](launch.tsv).
T237 defines clock, axis and binary32 conventions. Compare
measured XYZ and signed forward separately from predicted
muzzle WXYZ. Sim-84 differs on 124 states and 3 scheduled checks.
