# T540 · Unobserved riders and alternate deaths

Use the [T523 water procedure](2026-12-31-walker-rider.md) on
the [sim-112 installation](../reproduction/sim-112.md). Preserve
the earlier pair IDs and form a new ordinary and observed pair per
entry. Start with the first listed scout count. Increase by one
when an active death group remains unobserved, up to eight scouts.
Stop if there is no death transition or no attachment and retain
that outcome. Do not select an action directly.

| Family prefix | ID | Class | First count | Death groups | Fold | Watch endpoints |
| --- | --- | ---: | ---: | --- | --- | --- |
| cargoXSL0305 | xsl0305 | 3 | 0 | 433 | none | 2, 3 |
| cargoXRL0305 | xrl0305 | 3 | 0 | 337, 338, 339 | none | 11 through 18 |
| cargoXRL0302 | xrl0302 | 1 | 0 | none | 335 | 6 through 10 |
| cargoXSL0101 | xsl0101 | 1 | 2 | 406, 407, 408 | 409 | 8 |

Append the decimal count to each prefix. The last row continues
two older cases that both used 408. Retain the existing script
seed 422 and engine seed 9821. Validate each class and seat
availability against the [transport table](../reference/fixtures/T306/transport.tsv).
Use the URA0104, original flat test field, tick 250 loss, tick 500
cap and original marker order. Preserve all parents from each
endpoint through root, sorted and deduplicated by slot. Include
the earlier controls, action phases, timer reads, surface crossing
and helper call observations in the observed arm. Keep nominal
action availability separate from loaded paths and actual reads.

Do not require a death action on the fold-only XRL0302. Record
whether the amphibious XRL0305 survives. Compare actual state,
check, view, ordered entries, common markers and outcomes including
missing rows. Compare live and post-cap samples separately.
Require an observed discrepancy before changing a provider.
Preserve signed transforms and controller order in every screened
handoff. A timer or projectile problem needs a check at the actual
consumer in addition to a sampled position.

## Quarantined XRL0302 diagnosis

Keep the ordinary runner's failure. Both original arms raised
one additional activation fault on a discarded object in writer
and reader. The observed run places it between the last control
at 255 and the rider sample at 256. The ordinary run places it
between detachment and disappearance. Preserve the exact script,
replay, event stream, manifest identities and fault intervals
from these two [screened observations](../reference/fixtures/T540/faults.tsv).

Allow a separate diagnostic command for that pair alone. Require
the normal input, engine, mount, state, trace and registry checks.
Check the original fault counts against the two measured runs and
the candidate startup warning, extra fault, traceback fingerprint
and event interval against the [portable trace digest](../reference/fixtures/T540/fault-portable.tsv).
Normalize both mount prefixes in the traceback. Reject a
changed, new or missing fault. Compare state and ordered probes
as usual. Save only quarantined results. Do not issue a verified
batch receipt, use this pair for clean coverage, suppress the
fault at runtime, or infer normal play from this test.
