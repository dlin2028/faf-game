# T344 | Isolated UEL0106

Use the T343 count-safe observer with the T338 pilot reduced to
UEL0106, one XEL0305 and URB1201. Preserve positive Z heading, target
offset (+6,+8), arrival 20, cap 200 and lab seed 9821. Translate the
actor from (44,16,72) to (92,16,88). Source and native recording
digests are in lone338-pins.tsv.

All 58 calls have births and matching direct slot and muzzle positions.
The paired state, check, view, ordered entry and common event streams
match through the cap. Join shots in occurrence order for this
actor only. Compare each job to its own reference on world positions.
In reduced.tsv, w denotes WXYZ and v denotes velocity XYZ at projectile
return. The fields tick, selector, w, v and the complete five-sample
target health trace are unchanged relative to T338. The relative
position comparison subtracts each actor spawn from each birth.
Thirty X residuals differ by at most 2^-18. The last position.tsv
column counts differing points after translating a T338 world birth
by (+48,0,+16) and rounding the result to binary32. Keep the original
values for the translated trial. They need not equal a translated
and re-rounded prior point.
