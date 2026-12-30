# Sim-104 · Shipyard engineer release

Apply the [T481 local requirements](2026-12-30-yard-products.md)
to the [sim-103 provider](../reproduction/sim-103.md). Retain
both prior profiles, the earlier editions and the sim-32 default.
Keep both engineer models, factory attachments, clips' frame
counts and durations, group 168 and all unrelated channels.

Use the [six screened channels](../reference/fixtures/T479/reference/products/minimal-inputs.tsv)
and their [binary32 samples](../reference/fixtures/T479/reference/products/minimal-values.tsv).
Resolve group 91 slots 1, 2 and 4 to Lug1, Lug2 and Lug4.
Resolve group 169 slots 4, 5 and 6 to Lug4, Turret_Barrel and Lug6.
Check the V2 channel identity, consumer, parent, scale and signed
rest pose. Reject missing, extra, reordered or differently bound
inputs. Replace in place and append absent selectors in numeric
order. Compare both independent encoders byte for byte with the
[isolated actions](../reference/fixtures/T481/intervention.tsv).
The other 1,775 model and action files must be unchanged.

Replay the [eight factory recordings](../reference/fixtures/T481/trials.tsv)
on the new installation with no diagnostic layer. Require the first
differences at script ticks 14 and 135 to disappear. Check the
held pose, fractional phases and inheritance with the
[screened observations](../reference/fixtures/T479/reference/products/requirements.md).
The unchanged live controls must still agree. Verify the 36 coastal
recordings, 1,418 earlier systematic recordings, ordinary transport
and observer controls, focused combat, T03, T04, T07 and T114.
Track tail changes, missing native reports and new disagreements
separately. Continue the AI and stock-field campaigns.
