# T422 · Carrier loss and sinking

Use the [fixed setups](../../../changes/2026-12-29-cargo-water.md)
with the [paired runner](../../../../tools/differential/README.md).
The [screened reference index](index.tsv) lists LF-normalized
measurements and receipts. Use separate reference and candidate
directories for each family. Issue the same job on the pinned
scfa-re engine and FAF 3840 inputs, with the Actor Lab map. Keep
the recorder and reference consumer on the reference side.
Generate each set with `plan --family`, then use `run` on the same
cases and `compare` on the five installed reports.

| Directory | Family | Rider | Prelude scouts |
| --- | --- | --- | ---: |
| pilot | cargoPilot | UEL0303 | 0, 1 |
| two | cargoScout2 | UEL0303 | 2 |
| three | cargoScout3 | UEL0303 | 3 |
| land | cargoLand | XSL0101, XSL0104, DEL0204, UAL0303 | 0 |
| seek | cargoLandScout | XSL0101, XSL0104, UAL0303 | 1 |

Each directory gives `native` and `paired` receipts, `through-cap`
including beat 500, and action and model `reads`. `visits`,
`selected`, `clocks` and `stages` record direct observations
and computed values. The prior phase interpretation in `fit`
is retained for comparison. For the additional riders use the
[continuous phases](land/cargo-phases.tsv) and [contributing
stages](land/cargo-stages.tsv). Use `f32(seconds × f32((frames − 1)
 / duration))` and apply held transfer before death. The 30 pairs
of [prior and current roots](land/cargo-roots.tsv) agree. Aim
is incompletely reconstructed for 3 of 100 XYZ and 8 of 100
forward samples on these paths. In the [69 UEL0303 samples](timer-locals.tsv)
every XYZ fits, with a remaining projected forward difference on
18 at 294. Compare actual simulation readings separately.

Use [T415](../T415/S51-14727-impact.tsv) and the T422 timer rows
as a union. Duplicate rows for group 162 slot 3 and group 163
slots 3 and 8 were identical and are stored in T415. The
[carrier check](land/carrier-265.md) identifies the decisive
prior skin and the scope of the fractional-phase inference. In
[carrier receipts](carrier-receipts.tsv), `carrier-265` files
are under `land` and other files are here.

## Live and ordered comparisons

The [per-job scores](sim-96.tsv) bind the same recordings, job
scripts and sim-96 manifest in each arm. The [diagnostic layer
identities](layers.tsv) hash sorted path, length and digest triples
encoded as a JSON array with final LF. Counts include ordinary and
observer runs. All 11 observer pairs were neutral. A matched event
stream covers the observations enabled for that job.

| Arm | Live | Ordered | Different states | Failed checks | Different entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Installed sim-96 | 2/22 | 6/22 | 4,408 | 94 | 10,670 |
| UEL0303 prior S51 intervention | 8/8 | 4/8 | 0 | 0 | 0 |
| UEL0303 with measured timer paths | 8/8 | 8/8 | 0 | 0 | 0 |
| Other riders only | 10/14 | 10/14 | 890 | 18 | 2,312 |
| Carrier only on the same set | 6/14 | 6/14 | 1,694 | 36 | 3,762 |
| Both except 408 | 14/14 | 12/14 | 0 | 0 | 0 |
| Complete applicable changes | 22/22 | 22/22 | 0 | 0 | 0 |

Only DEL0204 matched both live runs before the intervention.
With the carrier fix, omitting group 408 still gives 438 and 382
different XSL0101 probe events. The complete diagnostic layers
matched 11,022 states and views, 242 check packets and 111,068
ordered entries. After the cap, 138 view and 310 entry differences
remain and no run is strict. Groups 407, 411, 412 and 86 have
no positive activation here. Keep these cases separate from installed
verification and natural outcomes.
