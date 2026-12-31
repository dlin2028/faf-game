# T593 · Hovercraft loss on the water

Use the 3840 mobile destruction path for UAL0205. The
[screened controls](../v2/attachments/controls.tsv) give 17 slots
with scale word `3e000000`. The sim-116 comparison identifies
parent differences on 4, 6, 7, 12 and 15. Sim-117 changes no
UAL0205 file. A historical wreck effect on an original map used
some of these numbers. It cannot establish that an active hovercraft
or its water timer reads them. Keep the two consumers separate.
Use no original map in the trial.

## Inputs

Generate `hoverLoss` in the existing water suite. Use IDs
`hover-593-ual0205-0-a` and `hover-593-ual0205-0-p` in that
order. Here 593 is the job generator version. The Actor Lab match
seed remains 9821. Require the flat field, no carrier, zero heading,
two hold-fire commanders, 500 completed beats and no changes to
the existing water families.

At script tick 5 create one completed UAL0205 for army 1 at
X 112, Z 192, water elevation 12 and terrain elevation 4, with
the Water layer requested. At 10 record its current position,
confirm Water and kill it. Observe removal or presence until 499.
Use the water probe in the second arm only. Take the parent list
in numeric order from V2. Require the exact sequence
−1, 0, 0, 1, 1, 1, 2, 2, 2, 5, 8, 0, 9, 9, 10, 10, 10.

If the timer runs and does not cover all five candidates,
add `hoverLossScouts` with identical pairs using counts 1, 2,
3 and 4 in place of zero. Follow the standard scout prelude.
Create that many UEL0101s in increasing order at X 96, 112,
128, 144 and Z 64 on land. Kill them in creation order at 6.
Retain each pair. If a candidate is still absent after these,
report it as untested. Use no forced selector or scripted
replacement of the random stream. Reject other counts, IDs,
layers, seeds, fields, units or arm substitutions.

## Measurements

First compare the two reference arms and the native self-reads
under the same pins, mounts, commands and caps as T584. Confirm
the installed model path, every shared marker and ordered live
state, report and entry. Keep missing reports, warnings and tails
separate. Match each actual numeric timer selection to its
preceding random call, range and ordinal. Record its XYZ, body XYZ
and WXYZ and all ancestor XYZ and forward readings. Capture the
surface comparison, offset, scale, lifetime and following draw
order including skipped calls. Keep unrelated reads separate.
A missing callback is not a matching timer observation.

Compare installed sim-117 on the same recordings. Check the first
unequal state, check, ordered entry, marker, parent and final
point. Verify against both ordinary and probe input and retain
negative results. Correct only measured paths after a separate
intervention specification. Preserve old tests, generated artwork
and previous editions.
