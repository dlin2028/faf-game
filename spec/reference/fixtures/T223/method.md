# T223 • Ordered weapon survey

Use [the V2.1 procedure](../../../v2/README.md#weapon-queries).
The specification review joined the 675 registered IDs to the
FAF 3840 declarations and direct T06 model queries. It compared
the two installed editions against the same providers and
repeated the comparison. An overriding FAF model wins over the
base provider. The 40 retained FAF models have matching source
hashes. The remaining 175 are independently generated.
The historical comparison uses only the direct model join.

## Run the audit

From the project root, after verifying the installation, run

```powershell
node spec/v2/weapons.mjs 'out/Upgrade Lab/content'
node --test spec/v2/weapons.test.mjs
```

The command prints remaining differences by shared parent path
and puts paths with projectile queries first. It reads only the
generated models under the specified content directory. The
retained FAF archive must match the [pinned runtime](../../runtime-inputs.tsv).
Use the [sim-79 groups](../../../v2/weapons/groups.tsv) for
comparison. Identical file hashes extend that baseline to sim-80.

- [Weapons](../../../v2/weapons/weapons.tsv) includes weapons
  without racks. [Declarations](../../../v2/weapons/declarations.tsv)
  preserves the unit, one-based weapon, rack and muzzle key in
  declaration order. Preserve repetitions and empty labels.
  Historical change flags and the final slot in the control
  summaries refer to sim-79.
- [Models](../../../v2/weapons/models.tsv) records the provider,
  scale and comparison hashes. [Pairs](../../../v2/weapons/pairs.tsv)
  joins each resolved model to its exact name or numeric slot
  and retains every declaration key. Binding takes priority
  over ancestry, then scaled local XYZ and WXYZ. Keep signed zeros.
- [Controls](../../../v2/weapons/controls.tsv) contains parent
  slots and measured binary32 words along differing paths.
  Use the unscaled translation words for writing. On 90 of
  405 controls, division by display scale loses precision.
  For paths already proved equal, the audit reuses the verified
  sim-79 generated form when no separate reference row exists.
  The [supplement](../../../v2/weapons/supplement.tsv) keeps
  later associations and unresolved uses outside the T06 count.
- [Queries](../../../v2/weapons/queries.tsv) retains signatures
  from T01, T02, T03, T04, T06, T07 and T16. The T224 review
  associated each weapon call with all matching declarations.
  It separates entity projectile requests, weapon creation and
  beam setup. A shared selector does not identify which weapon
  fired. A setup call alone does not establish beam activation.
  The verified column describes prior direct measurements.

## Results on sim-79 and sim-80

Of 642 weapon records, 124 have no rack. The other 518 declare
661 racks and 876 muzzle positions. T06 resolves 860 positions.
These include five repetitions within a rack and typed numeric
zero requests. Of 707 named pairs, six names are absent on both
sides. Keep Turret absent on UAL0205, UAL0307, UEL0307 and
XSL0307. Keep Muzzle_R absent on UEA0107 and URA0107.

| Edition | Wrong binding | Parent path | Scaled local | Equal | Models with differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| sim-74 | 15 | 39 | 139 | 508 | 103 |
| sim-79 and sim-80 | 12 | 32 | 127 | 530 | 91 |

All 22 corrected pairs reached equality. Of the remaining 171
differences, 48 occur only on later racks or muzzles. The 35
numeric positions reduce to ten model and slot pairs. Two root
paths differ on XAB1401 and XSB2401 death weapons. No negative
special index occurs in the declared list. Separate event,
guidance and dummy weapons from ordinary fire.

Later evidence confirms eight more equal positions and two
additional shared absences. Six positions still lack direct
model evidence on SRL0310, UXL0021 and XSL0402.

All 22 weapon creation signatures in T03 and 13 in T07 have
matching static paths. T07 is a subset. Numeric slot zero
entity calls on four aircraft are consistent with a crash
helper. The query alone does not identify the projectile.
T16 has 41 differing paths on 21 units among 94 weapon creation
signatures. Verify each with controlled firing before assigning
a simulation failure. Preserve the distinction between repeated
calls and distinct signatures.
