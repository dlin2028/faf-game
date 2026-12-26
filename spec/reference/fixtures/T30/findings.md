# T30 results

The response model removed all **3,072** non-beam discrepancies from F3 across **11 stationary construction orders**, including three held-out orders. It introduced zero newly failing entries in those comparisons. Four of the 12 stationary scenes matched every state and check, including idle. The other eight retained beam differences. The generated walking pair still differs in both movement trials. Treat the stationary and moving results separately.

## What the cooperating units do

URB0101 and URB1101 each appear with two additional units, URA0001O and URA0002O. The ordinary army inventory omits them. Both have separate births, 30 health, a full completion fraction, a focus on the structure during part of construction and independent removal events. Across 13 reference orders the two units' reported work progress matched the structure's public completion fraction on all 3,887 observations with that focus. They did not report the Building or Attached flags, and the parent getter returned their own IDs. This supports treating them as active units. It establishes neither a persistent parent attachment nor their individual contribution to build rate.

In the forward case the commander first reported Building at 54. The structure and both partners were published together at 55. The two units first became observable to the script at 56. Resource usage first appeared at 56, positive structure progress at 57 and partner focus at 63. The factory reached completion at 357. The partners reported movement from 360 and disappeared at 395 and 383 respectively. The quarter turns produced births at 57 and the reverse at 59. All conditions preserved these timings. Opposite quarter turns exchanged which partner first focused at 65 and which at 66.

The same two projectile births appeared at beat 31 even in the idle condition. No changed projectile births, health, work, focus, movement flags, army resource samples, accepted sites or structure headings were found in any paired comparison.

## What changed across versions

* The forward scene had no differing beam entries with sim-8, forward or F3. Only the entity updates of units 2 and 3 differed, beginning on the native birth beat. At their first observable tick the two positions differed in height. The dry zero-elevation control reproduced the discrepancy.
* The first pilot on the forward case left both heights around 0.0195 world units low. The rebased proposal produced the same error and also failed at zero elevation. The response model exactly matched both scenes. The earlier negative tests remain in the comparison and sample tables.
* The primary travel case published the structure and partners at 177. The model-only sim-8, forward and F3 controls matched outside the beam. Substituting the generated walk alone reproduced both partner discrepancies. F3 with its generated walk and the response with its paired walk each left 626 changed partner updates.
* The movement reserve published those units at 182. Isolated sim-8 left 622 differing partner entries. Both isolated F3 and isolated response matched the non-beam stream. Each generated pair left 626 discrepancies. The activity and resource observations remained exact through completion.
* Across 15 comparisons against F3 or F3 with generated walk, no previously correct entry became wrong. Of the entries already failing in both versions, 115 beam entries and 1,252 partner entries had different values between versions. Equal failure counts alone would obscure those changes.

## Verification limits

The 14 scenes include nine original inputs, the zero-level control and four withheld sites. The held-out orders ran only after the response identities were fixed and the primary comparisons showed no new failed reference entries. The 14 clean servers and their reference readers agreed on all 3,594 live states and 77 scheduled checks. Each of the 88 clean replay conditions matched its observer passes on every native row. Every empty mount matched its reference. The final comparisons cover 25,088 in-window states and views, 537 checks and 223,242 ordered entries across those 88 conditions.

These tests use only the independent field. The observations isolate construction and movement effects. They do not establish the cause of an unrelated match's divergence or an internal model mechanism. For the two partners, the first script-visible position was measured one tick after publication. See [methods](methods.md) for scope and [the validator](facts.test.mjs) for the portable checks.
