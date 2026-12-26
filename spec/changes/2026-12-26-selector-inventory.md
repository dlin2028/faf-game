# Sim-30 selector inventory

Admit 20 case-sensitive names at 20 measured level-zero slots on 16 existing
unit models. Use the screened [T63](../reference/fixtures/T63/findings.md)
and [T59](../reference/fixtures/T59/findings.md) results under the
[evidence boundary](../reference/rights.md). This decision covers only the
inventory. It assigns no geometry, motion, parent, replacement name or
permission to publish. Keep every earlier measured name, slot and miss.
The names on URA0104 at slots 5 and 6 belong to new positive measurements.
The independent model design must accommodate them without changing any
earlier measured slot.

## Review order

Read the [T57 supplement](2026-12-26-trails.md) first. Process T63 before
T59 because the latter cites one of its controls. Within T59 process A29
before A52. Each request group consists of failures from one actor, model,
caller and selector. A citation supplies an existing answer to that group.
Only a new controlled pair adds a grouped validity query and a name.

| Case | Failed calls | Groups | Cited pairs | Calls with cited answers | New pairs | Ordinary misses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T63 A30 | 6 | 3 | 0 | 0 | 3 | 1,187 |
| T59 A29 | 1,100 | 25 | 9 | 672 | 16 | 3,240 |
| T59 A52 | 91 | 4 | 4 | 91 | 0 | 1,410 |
| T59 A07 | 2 | 1 | 1 | 2 | 0 | 784 |
| T59 A28 | 2 | 1 | 0 | 0 | 1 | 1,120 |

The 1,201 failures comprise 436 calls in groups with new answers and
765 with cited answers. Keep all 7,741 ordinary misses outside this
decision. UEA0104, URA0104, URL0309 and XRA0305 each gain two names.
Use the [three T63](../reference/fixtures/T63/a30-model-queries.tsv),
[sixteen A29](../reference/fixtures/T59/a29-model-queries.tsv) and
[one A28](../reference/fixtures/T59/a28-model-queries.tsv) rows exactly.
Preserve T06 target order per actor even where slot order differs.

## Required checks

1. Freeze all 145 tables independently of their runtime use. Use the names
   in each case's `files` object in `<case>-checks.json` in written order,
   with lowercase case prefixes. Use the T57 convention of UTF-8 compact
   JSON for the array of pairs of table name and whole TSV text. Normalize
   CRLF to LF, retaining the final newline. Require each SHA-256 below
   before parsing. Parse the same bytes that passed review. The fixed lists
   and digests belong to the inventory. A changed evidence file requires
   another review.
2. Reconcile the error order and multiplicities with requests, logged
   groups, status totals and the observed split. Require the actual T06
   unit, test, model, recording, measured bound and data reads. Match the
   exact native caller, argument 2 and selector. Trail, attached emitter,
   light-particle and beam calls use the extended rule. A29 XEA0002
   `Shell01` is one strict `cfunc_UnitHideBoneL` failure. Its log stack
   says `HideBone` even though the summary lacks the caller. A missing
   actor or caller in a log cannot supply an attribution by itself.
3. Match every citation to the previously accepted test, unit, model,
   spelling, positive slot, source file and case. A29 cites eight T57 A30
   answers and T63 A30's UEA0305 `Turret_Down_02`. A52 cites two T57 A30
   and two T59 A29 answers. A07 cites T53 D09. No cited pair may reenter
   the inventory as a fresh measurement.
4. For every fresh positive, check the ordered target and per-unit count
   against the selected request and T06 profile. Require the four plain
   and observed arms for the reference and the measured provider, sim-29
   for T63 or sim-26 for T59. Each arm uses the same recording, 5,334
   registrations, 61 states and two checks. Keep final3's single report
   separate from the two reports on the other profiles. Preserve the one
   reported mismatch and exit 1 for the non-reference arms with two reports.
   Require a single observed `cfunc_EntityIsValidBoneL` reference hit at the
   exact index and the corresponding provider miss, both corroborated by
   logged validity. Neither an ordinary miss nor a request alone suffices.
5. Reject any conflicting slot, previous binding, out-of-range index,
   unsupported model, duplicate pair, unqualified target or extra control.
   Check these relations independently of the table pins so that updating a
   digest alone cannot make incompatible evidence admissible.

| Case | Tables | SHA-256 of normalized evidence |
| --- | ---: | --- |
| T63 A30 | 33 | `9617d6cf1e8a1d8d06ec8bf82c192a2dff490cfca494a47f5f09aaaf8650c306` |
| T59 A29 | 28 | `99efb3c4c10ef6c0e91af35ec4c80e42603dd366a222444abb839f45594d304b` |
| T59 A52 | 28 | `04464d5a9d25169d216740cc70f605ab2c7ea07943a08d7dca8d9e517d1be450` |
| T59 A07 | 28 | `b329092c541231024dbd40a19ef745978037cf1d1bc72ef551ae9d1649914511` |
| T59 A28 | 28 | `a51cca46d3dcc94816cd8e4e43955d8e3b9539acd5f32e068cd2eba23e2f3564` |

## Acceptance

Run both evidence suites and the inventory tests. The inventory must
reject a changed table in every field and inconsistent controls, citations,
callers and results. Compare `node spec/inventory/catalog.mjs --propose`
against the previous canonical catalog before updating the active inventory
pin. Require 5,497 generated query groups and 1,496 names, with 428 generated
models queried and every other total unchanged. Removing the 20 new queries
and their 20 names must restore the prior canonical digest
`5e2172357edac306554596a2991525fdedc6428fdcc7b1b371c06d3769422802`.
The proposed canonical SHA-256 with the changes is
`ed6d323130fd06cc1204db8c23fa92725ecac76d913d35f9f349766e5a8a0031`.
No new resource path, retained query, model dimension or animation follows
from these observations.
