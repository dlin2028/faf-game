# T434 · URA0401 water timer after takeoff

Use the T387 S50 recording at completed state 21,174. The
reference timer point on entity `301000ec` (unit record
`001000ec`) is above surface Y
17.5. The sim-97 reader places it below that surface. The two
readers agree through state 21,173. They have equal random state
blocks at 21,174 with cursors 124 and 123. The first computed
check difference is at 21,200.

Sim-97 supplies the rest geometry and the measured landing
channels. The prefix uses the takeoff action (group 198).
Preserve the engine's controller order, timer logic, water test,
source of randomness and number of draws. Restore only the
measured actions capable of contributing the point.

## Test the first cause

1. Read the [screened action inputs](../reference/fixtures/T434/ura0401-198-timer-inputs.tsv)
   and [local component sequences](../reference/fixtures/T434/ura0401-198-timer-values.tsv).
   These are selected T367 functional measurements. Check the
   registered model, clip, exact scale `3e4ccccd`, numeric slot,
   selector, parent, unscaled rest and per-track digest against
   V2. Slots 1 through 6 have parent 0. Slots 13 through 18 have
   parents 1 through 6 respectively. Use the existing generated
   names `Lug` followed by the decimal slot. Never sort those
   labels lexically.
2. Retain all existing tracks in their previous order. Append
   slots 1 and 13 for the isolated test. Test all twelve for the
   candidate. Each component is either one signed binary32 word
   repeated for all 121 frames or 121 words in playback order.
   Reject nonfinite values, a wrong frame count, duplicate
   selector, changed signed digest or binding. Preserve the
   existing rate and duration. Keep model, root, weapon inputs
   and group 200 unchanged.
3. Compose the existing clip delta per slot using the V2
   [evaluation rules](../v2/evaluate.mjs). Apply the inherited
   parent chain 0, 1, 13 at the held clock. Reproduce the two
   sides of the threshold with the prior and corrected inputs.
   Do not hardcode the entity, water height, clock or random state.
4. Verify the complete ordinary S50 replay, including its later
   takeoff and landing reads. Also repeat the S29 test and the
   relevant transport and impact cases. Distinguish the first
   pair of directly observed controls from their siblings. A
   prefix without later results is insufficient.

## Observed result

The [paired timer](../reference/fixtures/T434/S50-21174.md)
isolates this first operation. Changing just the parent and child
recovers all eight results but leaves 527 unequal states and ten
checks beginning at 23,265. The [full twelve-track intervention](../reference/fixtures/T434/trials.tsv)
matches all 23,792 states, 476 checks and eight timed results,
including the reader tail. This establishes a difference between
the two interventions. It does not establish that each sibling
individually changes an outcome.
