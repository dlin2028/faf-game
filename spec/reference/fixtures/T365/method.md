# T365 | DRL0204 sinking in T360 S53

At completed state 6216 the sole unequal entry among 1,928 is
e 00000068. Its previous body is identical on both runs. The
newly attached Sinker 1000000d receives the previous post-controller
root XYZ and owner body WXYZ. Compare the ordered evidence in T360
S53-6216. The simultaneous reclaim on the other side of the map
matches. No T364 naval death action had been read by this state.

Use S53 native c9b356ae12bfb25a91edde439d9d62bc57f56ac156a1ae61aa58781cecf6556e,
diagnostic prefix 9aae28b55ecbab039e20db651e09c11f1badfaa0512ec78d2de486d462f2db11.
The reference snapshot digest is
b42af26ea870df31fa8c8cc568a732ff8c80210280473a5577d471050a1af698,
sim-92 2cabef0bafc30652bde1101965a2326c9e352078761b88b5a883c55e0980a05a.
reads.tsv counts archive or generated reads. Resolve each clock by
actor and enabled slots. A different controller on the same path
has phase 22.792476654052734. The relevant actor has phase
28.427141189575195 in the current pose.

## Minimal route

Use the exact 23 existing rests and parents at scale 3dae147b.
Retain the existing bindings. Only group 15 ADeath01 root 0 is
needed for this read. Apply the T272 signed inputs.tsv and values.tsv
to all 51 keys, duration bits 3fd55555. The root is constant and
differs from rest. The isolated generated action digest
80c35c12e180cc6f8362f956757b8aab05610271691fee01705de1d5910bb5f7
matches all signed root keys. Both model and action are generated,
so no mixed pin is needed.

Both controllers have all 23 slots enabled. Begin with scaled rest.
Apply group 17 fold held at rate 1, seconds 2.5, phase 75. Apply
group 15 death at rate 1.0528571605682373. Accumulate binary32
steps of 0.1 times rate, then multiply by the rounded 30 frames per
second. Advance 8 is phase 25.268569946289062. Advance 9 is phase
28.427141189575195. For each bound slot use V2 interpolation and
join the result with the inverse unscaled rest, scale only delta XYZ
and join with the preceding local. Keep the fold root operation even
when the unscaled key equals rest. Omitting it fails all four saved
root comparisons. Compose local with body after both controllers.

At 6215 the reference world root XYZ is 436227ef 41f00131 443053e4.
The sim-92 result is 43622b5e 41ef1d32 44305139. Each matches its
own Sinker birth exactly. In both cases use body WXYZ
3f779046 3c364a9f 3e81dc5b bc9d766d for that birth. The actor
position already reflects the attachment by 6216. Use stages.tsv
to check both sides before and after. Confirm with the ordinary
S53 replay and keep later differences separate.

## Child routes

children.tsv checks every saved previous and current local. Seventeen
reference slots at each state distinguish fold then death from the
opposite order. Slots 1–12 and 14–18 require that order. Apply the
identity yaw to 7 and the measured pitch 3f800000 b80dc000 00000000
00000000 to 13 after animation, composing pitch with the animated
WXYZ. All 92 calculated locals then match. Parent results, composed
world transforms and forward vectors are calculated from those
confirmed locals. Child slots do not feed the root read.

Keep the 18 omitted group 15 tracks under child-inputs and child-values,
and the 15 separate group 17 changes under fold-inputs and fold-values.
The latter are slots 2–6, 8–12 and 14–18. Preserve group 17 bindings
0, 1, 7, 13, 20, 21 and 22, and the missing 19. Bind by the exact
existing generated label at each numeric slot. There is no name
collision. paths.tsv compares all six actions. Groups 14 and 16 have
no positive prefix read, but both occur later in S53. Test those
separately. No additional child effect on the current divergence
has been established.

## Follow-up at state 8020

After changing only the group 15 root, the next unequal entry is
e 00000061 among 2,247 at 8020. Use prefix
ad7dedad087ba2927eac82f74ec95dd11cfce0ad94abde8651e8d909b6271b9a.
Reference frame e721bf640d56d14b19e0b8702c9dba6e1c37122d1e23faaf5624a939cff22403
is paired with the root15 frame
03bed418c174451a2f7d989bc4f0a26af1c1f40c009671c7f4c78613d3104da0.
other-reads.tsv confirms group 14 in both prefixes for this state.

The unit has all 23 slots enabled in both controllers. Apply
AUnfold group 18 first, then ADeath group 14. The clocks advance
at 1 and 0.7852625846862793 respectively. At 8019 the phases are
45.00000762939453 and 18.846302032470703. At 8020 they are
48.00000762939453 and 21.202089309692383. The same measured pitch
on 13 follows both. Seventeen slots in each reference pose
distinguish this order. Reconstruct all 92 signed locals exactly
using other-children.tsv. The group 18 root already matches and
its rest contribution must remain active.

other-stages.tsv shows the previous root giving Sinker birth XYZ
433bbab1 41effa0b 4405bd82 on reference and 433bbe0c 41ef7a1e
4405bbe5 on root15. For group 14 only, other-inputs.tsv and
other-values.tsv supply a constant root equal to its signed rest.
The generated 1,904-byte action
ce0a130210d82eb850364a959927e6d7b3eeb3fa53576eb0d92618d12b8f5b44
matches all 51 root keys. Group 16's root already matches.
The optional other-child and unfold files isolate the remaining
18 death and 15 unfolding slot differences. Keep them separate
from the two targeted root changes.
