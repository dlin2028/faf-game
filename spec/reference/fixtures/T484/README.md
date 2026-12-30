# T484 · Remaining upgrade orders

Run [industryUpgrades](../../../changes/2026-12-30-upgrade-remainder.md)
using the [paired runner](../../../../tools/differential/README.md).
Use a fresh output directory for each provider and the sim-104
installation for the candidate. Use seed 9821 on the independent
flat and beach fields.

```powershell
node tools/differential/main.mjs plan --family industryUpgrades --out C:/lab/advances
node --test tests/differential-upgrades.test.mjs tests/upgrade-ledger.test.mjs
```

All [eleven pairs](pairs.tsv) were neutral through the requested cap.
The [site histories](sites.tsv) show all 32 upgrades starting work,
holding the same partially built entity at a fixed fraction for 15
samples and resuming on it at script tick 46. All completed. Twelve
headquarters also completed and released their mobile products.
Some [attachments](holds.tsv) moved throughout the pause. The first
resumed work and the first advancing upgrade clock sample can be a
tick apart.

All [22 recordings](recordings.tsv) match on 42,122 states and views,
864 computed checks and 828,986 ordered entries. All scheduled reports
are present. Three probes disagree on 21,304 of 680,269 sampled point
readings. The mass trial first differs at tick 13, shield at 14 and
the second land support trial at 25. These differences do not affect
the observed completion or interruption results. See the
[isolated controls](../T486/README.md).

No pair member passes through both reader tails. There are 115
unequal view and 1,460 unequal entry rows after the caps. Each
reference process logged a preference warning and its traceback.
Keep the scope to these particular orders, recipients, fields and
time intervals.
