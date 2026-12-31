# T491 and T492 · Four resource cycles

Run the [economy schedule](../../../changes/2026-12-30-economy-controls.md)
using the [paired runner](../../../../tools/differential/README.md)
and [production controls](../../../changes/2026-12-30-production-controls.md).
The pilot contains the Aeon and Seraphim cases. The other group contains
UEF and Cybran. Compare both ordinary and observed scripts using the
[recorded identities](probe-pins.tsv). The schedule has five controlled
withdrawals and grants in each run.

```powershell
node tools/differential/main.mjs plan --family economyStores --out C:/lab/economy
node --test tests/economy-cycles.test.mjs
```

## Live results

All three variants matched the same eight reference recordings through
beat 200 on 1,608 states and views, 40 checks, 17,008 ordered entries
and all common behavior. No terminal result was recorded. All four
ordinary and observed pairs agreed on common inputs and effects through
the cap. The [trials](trials.tsv) include 32,978 reference markers
across both arms. The observed scripts directly query positions and
directions. They do not establish individual emitter calls.

| Candidate | Unequal numeric | Unequal named | First script tick | Strict incl. tails |
| --- | ---: | ---: | ---: | ---: |
| Sim-105 | 10,670 | 2,716 | 5 | 0/8 |
| Rest only | 6,364 | 191 | 6 | 0/8 |
| Rest and actions | 0 | 0 | None | 1/8 |

The private layers cover the first eight and all ten [files](files.tsv)
respectively. Use their JSON arrays of path, size and digest in the
listed order with one final LF. The SHA-256 digests are
`337cf847e847c74bbbd2e34dec2322906da2e577b23b20807f607fca704c2da2`
and `871d1c86429f13da1c393e0d5b2151673e30a1d19950bd5b4d18e8c566955658`.
The [87 slots](slots.tsv) cover all 16,878 numeric observations.
All 3,492 named positions agreed with their own numeric selections.
Both providers read the two animation paths and matched 388 clock
samples. The UAB1102 opening retains signed transitions on numeric
slots 7 and 26. Pin both channel digests during validation.

## Order and precision

The [shared balances](balances.tsv) are hexadecimal binary32 words.
At tick 5 all buildings report complete. At tick 6 income goes from
2 to 12 energy per tick and storage rises from 4,000 to 14,000 energy
and 650 to 1,150 mass. The [selected effects](probe-effects.tsv)
separate incoming amounts from settled balances. Full grants are
capped. The debit at 32 is immediate. Its zero ratio drives tick 33
even though the resource readings at 33 include the new grant.

For a storage controller compute the target as empty × (1 − ratio)
plus full × ratio. Update the offset as 0.9 × previous plus 0.1 ×
target. Round each operation to binary32. Rotate the offset by local
WXYZ, add to scaled local XYZ, then apply the parent. Retain the
orientation. UEB1105 starts on creation. Others start at completion.
The four retained stores use Z from −0.6 to 0 on UEB1105 slot 2,
Z from −0.3 to 0 on UEB1106 slot 1, Y from 0 to 0.8 on URB1105
slot 1 and Z from 0 to 0.61 on URB1106 slot 1.

The [timing checks](probe-order.tsv) retained 1,746 exact readings
with the prior final ratio. A pre-debit ratio from the prior tick
retained 72, from the current tick nine, and blending immediately
at tick 5 retained 756. Their first differences were at ticks 13,
6 and 5 respectively.

The [plant controls](plants.tsv) use generated numeric bindings.
Columns X through QZ give constant or frame-indexed binary32 values.
Check each against the signed V2 channel digest in slot order.
The [selected stages](probe-stages.tsv) record 243 boundary samples.
The [projection checks](probe-coverage.tsv) cover all slots.
Body WXYZ, world XYZ and forward were observed. Local stages and
world slot rotations are calculated. Forward leaves roll open.
