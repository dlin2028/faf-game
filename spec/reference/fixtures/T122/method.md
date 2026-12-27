# T122. Which ship binding changes which history?

The [T110 recording](../T110/a29.md) and [T115 servers](../T115/findings.md)
split at 21,518 with the whole URS0201 model. The first changed
selector in query order was `CannonBarrel_L`. [T113](../T113/findings.md)
found distinct land and air cases. [T116](../T116/findings.md) followed
the model donor in both directions. None of those exchanges separates
the two terminal controls. This experiment does so on the sim-33
background. It keeps the older aircraft on both sides.

## Derive and admit the installations

Use the [B and S installations](../T115/inputs.tsv) in runs 1 and 3.
Verify their full manifests, scripts, tools and every installed file.
Require 6,500 paths and exactly one changed file, the level-zero ship at
`content/units/urs0201/urs0201_lod0.scm`. Its SHA-256 and length must
equal the [corresponding forward or reverse donor](../T110/a29-reversal.tsv).
The two assemblies are diagnostic inputs. Never publish a hybrid as a
game edition. Use the pinned engine and nine FAF 3840 packages.

Take the two [authored changes](../../../changes/2026-12-27-creation-bindings.md)
in physical order. The unit of intervention is the **entire joint**
including the label, parent, local transform and inverse bind.
Take all other joints, hierarchy, weights and streams from B.

| Code | Slot 32 | Slot 38 | Unpadded label end | Joint start | File bytes |
| --- | --- | --- | ---: | ---: | ---: |
| B | Lug32 | Lug38 | 480 | 480 | 322,812 |
| C | CannonBarrel_L | Lug38 | 489 | 492 | 322,824 |
| H | Lug32 | AA_Barrel_L02 | 488 | 488 | 322,820 |
| S | CannonBarrel_L | AA_Barrel_L02 | 497 | 500 | 322,832 |

1. Parse each release mesh under the [binary rules](../../../forms/README.md#mesh).
   Require 45 joints with labels starting at byte 64 in slot order.
   Require matching 108-byte records outside the two selected slots
   after excluding only each absolute label pointer at record offset
   92. Require identical vertex and index bytes. Keep absolute offsets
   B, V and I at header bytes 8, 16 and 28 consistent with the new
   aligned labels. Zero the label padding. Do not interpret a label
   offset as a slot number.
2. Independently encode each combination from the two authored mesh
   recipes. Require the same output for the entire file, including
   signed zeros. Reconstruct B and S as controls. Undo each change
   separately from S and repeat the change from B. Require the same
   C and H in either direction. Reject an incorrect donor, swapped
   parent, stale pointer, extra transform change or changed index.
3. Predict all manifest bytes before any run. Replace just the file
   length and digest of the existing ship row of B, using the same
   manifest encoding as [T110](../T110/a29.md#one-model-explains-the-first-change).
   Check the corresponding operation from S. Make two independent
   private installations for C and H with complete file copies.
   Recheck all inputs, including no links, before and after each role.
   Reject any unlisted file or mount. Use only new, private output,
   profile, cache, vault and scratch directories. Never replace a
   recording, outcome or failed attempt.

## Predict and test the short attacks

Take the exact [T113 inputs](../T113/inputs.tsv) of the older background.
Keep the four roles, clock and Relay checks, error and shutdown
accounting of [T116](../T116/method.md). Verify the original T113
odd runs as B controls. Its even runs use T with both new aircraft.
Treat those even runs as history references. Verify the closed S
automatic controls in T116 runs 13 and 15 against their own receipts.
There is no historical S hold trial. Run B and S afresh on all four
cases, including hold. Require B to match the odd references and S
to match the even ones before testing C and H. Run the
[Relay and clock controls](../T113/controls.md) on each kit before any actor.
Keep the first strict launch rejection and require the same narrow
[diagnostic signature](../T113/restart.md) as the background.
Keep the same `provider-lab/sim-33` suffix in separate roots
for the four actor kits so this check can use the B receipt.
Do not use this signature to excuse any gameplay error.

Then use the identical ship, weapon labels, ordered inputs and
[ordinary combat sequence](../T113/method.md#separate-combat-from-induced-calls)
for each row. Run C and H independently. Use seed 9821, speed 10
and cap 220. Compare every pair within one case at equal focus.
No script, CLI or aim changes between C and H. In particular the air
target may change layers.

| T113 control runs | Target and fire | Predicted C history | Predicted H history |
| --- | --- | --- | --- |
| 33 and 34 | Land hold | Both | Both |
| 35 and 36 | Land automatic | 36 | 35 |
| 37 and 38 | Air hold | Both | Both |
| 39 and 40 | Air automatic | 39 | 40 |

Require each admitted arm's 221 live states, checks 0 through 200,
army-zero packets and ordered entries, actor and damage events, action
order, focus, reader status and registrations. Compare reported checks
by source, value and actual advance position. Count omitted and extra
reports independently. Compare shutdown rows separately. Keep an
unmatched suffix even when the other values agree. Verify active
level, model reads, caller, argument 2, selector status and result.
Relate firing to native projectile creation, distinct updates and
health changes only under the T113 attribution rules. Preserve the
later `Torpedo_L` failure and any new failure as observed. A different
query position alone does not date an in-game event.

The predicted land split starts at state 21, the air split at 11,
both at the first later check 50. Score the prediction on 0–170.
Use states 171–220 and check 200 as the held interval. A recovered
outcome alone cannot establish that an intervention tracked its donor.

## Test the full match independently

Use the [T117 rules](../T117/method.md), its ordinary tools, native
default lead and cap 112,000. Start the exact A29 match from zero
without a diagnostic map, query tool or actor script. Compare C and H
with the closed B and S runs after independently confirming B and S
through their live ends. Use their [T115 prefixes](../T115/findings.md)
as further controls. A failed short attack prediction does not excuse
a missing match comparison. An invalid installation blocks both.

Predict C follows S and H follows B through state 21,518 and check
21,550. Test each first on the inclusive prefix through 21,600.
Then compare the remaining live intervals through the earlier end,
all later checks, actual reports, tails, army results, winning team
and the first difference on every edge B–C, B–H, C–S and H–S.
Test the stronger prediction of complete history agreement with the
same donor separately. For C or H that reaches the cap with a complete
server trace, apply the [T120 extension procedure](../T120/method.md)
once from zero using that C or H kit in place of the T115 combination.
Keep the original stop and every result. A cap without a winner has no
predicted winner credit.

Verify each recording separately at focus −1 with its own installation.
Reopen the closed evidence independently. Publish first and last unequal
beats, unequal totals, later rows, results, identities, warnings and
failed predictions. Retain any ambiguity between a name and its authored
transform. No result establishes an original geometry, an original peer's
outcome or general interchangeability.
