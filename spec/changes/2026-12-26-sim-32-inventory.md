# Sim-32 selector inventory

After the [sim-30 review](2026-12-26-selector-inventory.md), admit
exactly five more named lookups on existing level-zero unit models.
The [T79 observation](../reference/fixtures/T79/attribution.md) accounts
for 60 failed calls in the sim-30 A29 game. Its 2,716 ordinary misses
stay outside this decision. The [paired controls](../reference/fixtures/T79/short.md)
measured the five positive reference slots below in T06 creation order.

| T06 field | Unit | Selector | Index | Failed calls |
| --- | --- | --- | ---: | ---: |
| final1 | UES0202 | Back_Turret02_Projectile03 | 24 | 2 |
| final2 | UAA0203 | Turret_Muzzle04 | 10 | 32 |
| final3 | URA0104 | Char02 | 4 | 3 |
| final3 | URS0201 | AA_Barrel_L01 | 39 | 1 |
| final4 | XSL0303 | Exhaust_Center | 10 | 22 |

## Admission

1. Freeze all 21 screened T79 tables using the explicit list in
   [trails.mjs](../inventory/trails.mjs). Sort the basenames without
   `.tsv` in code unit order. Hash compact UTF-8 JSON of the ordered
   pairs of basename and text, converting CRLF to LF while keeping the
   final newline. Require SHA-256
   `e450d0ee42c745521a398636accd15b07441851488b383079cea909622c42b53`.
   Parse the same reviewed text. Require the T79 fixture tests for the
   recorded observations, role comparisons and reported coverage.
2. Read [the five queries](../reference/fixtures/T79/a29-model-queries.tsv)
   after T59 and before T07 corroboration. Match each to the failed
   request, full model path, direct reads, actor, field, recording and
   measured bound. Require one string test of argument 2 through
   `cfunc_EntityIsValidBoneL` with a reference hit and sim-30 miss.
   Keep the distinct plain and observed controls, including the single
   report on final3. Reject earlier positive or negative bindings,
   occupied measured slots, invalid indices and repeated pairs.
3. Add only one query group and one name per pair. Keep all earlier
   observations, including URA0104 slots 5 and 6 and all measured
   misses. This supplement assigns no placement, animation or geometry.
   It makes no claim about the cause of a simulation difference.

## Acceptance

Check the proposal before changing the [edition](../inventory/edition.mjs).
Require 5,502 generated query groups and 1,501 distinct positive names,
with all other totals unchanged. Removing just these five additions
must recover the preceding catalog SHA-256
`ed6d323130fd06cc1204db8c23fa92725ecac76d913d35f9f349766e5a8a0031`.
Keep the earlier twenty-pair rollback test. Run the inventory and T79
tests from a clean specification handoff, including changed evidence,
slot conflicts and malformed controls.

The reviewed catalog SHA-256 is
`52e35fa015990be068870171e4da94f1d7d67d07afcc87a22b121891759f4f62`.
