# T419 · Owner-created pod service

On installed sim-96, all ten runs matched live behavior and ordered
markers. The five ordinary and observation pairs were neutral. This
covers 6,810 states, 146 scheduled checks with all native reports,
6,810 views, 88,824 ordered entries, 55,920 script markers and
35,503 point readings. After the caps, 62 view rows and 773 entry
rows differed. State and check tails matched.

## Observed owner behavior

See the [scenario and scoring rules](../../../changes/2026-12-29-owner-pods.md).
All three pod registrations reached repair focus while the generator
gained health. Both commander pods stopped and resumed after their
owner's order was interrupted. The station pods kept working when
the allied engineer stopped. In the single-pod XEB0104 control, the
pod was the only observed repairer during all 40 gap samples with
increasing health. Multiple focused actors can share a health gain.

| Owner | Child | First seen | Socket | First attached | Final reattachment |
|---|---|---:|---:|---:|---:|
| UEL0301_engineer | UEA0003 | 7 | 19 | 32 | 191 |
| UEL0001 with LeftPod | UEA0001 | 418 | 20 | 441 | 815 |
| XEB0104 | XEA3204 | 7 | 5 | 39 | 253 |
| XEB0204 | XEA3204 | 7 | 5 | 37 | 216 |
| XEB0204 | XEA3204 | 7 | 6 | 39 | 197 |

The separate loss pair killed XEB0104's pod at script tick 110.
The old handle was destroyed by 116. The new lifetime reused entity
ID 4 at 362, repaired from 363 through 409 and attached at 457.
Across all 14 observed visits, exact body and root coincidence
with the socket began one tick after the attached flag. Commander
listeners fired. Station listeners did not.

No direct pod orders were issued. Independent repair, reclaim and
capture remain open, as do RightPod, replacement toggle behavior,
per-pod charges and full controlled slot quaternions. This evidence
extends T416 with owner-driven behavior. It leaves that earlier
land-creation result intact.

## Reproduce

Generate each input set from the project root with a new output
directory. Use the differential reference and installed lanes on the
same flat scenario and seed 9821. Preserve the native recording,
script digest and receipt for each pair.

```powershell
node tools/differential/main.mjs plan --family podPilot --out <first>
node tools/differential/main.mjs plan --family podOwners --out <second>
node tools/differential/main.mjs plan --family podReplacement --out <loss>
node --test tests/differential-pods.test.mjs
```

For the screened milestone, use `phase419{,b,c}/screened` and
`qualification27/differential/pods419{,b,c}-96` under the same work
directory. Run `node spec/reference/fixtures/T419/record.mjs ../.work <new-directory>`.
The collector verifies candidate digest
`dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198`
and uses only screened reference tables and candidate comparisons.

- `pins.tsv` records input and recording identities. `sim-96.tsv`
  separates live, ordered and after-cap comparisons.
- `children.tsv` indexes entity and lifetime. `intervals.tsv`,
  `visits.tsv` and `callbacks.tsv` give observed timing and association.
  `power.tsv` records the army economy. `rebuild.tsv` covers the loss
  trial, including the empty interval and replacement.
- `bindings.tsv` contains local rest XYZ and WXYZ before scaling.
  Scale XYZ only by the listed binary32 factor. `poses.tsv` gives
  inclusive script tick ranges with measured body XYZ and WXYZ,
  then world XYZ and forward for the numeric slot. Each component
  is an eight-digit binary32 word with its original sign.
