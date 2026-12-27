# Two supports for the second launch design

The direct-attachment proposal P2 matched the first scene in
isolation. It missed the rotated scene. In particular, the first
left shot in the rotated scene had X = 52.43853 while the forward
placement had Z = 81.4385223. After subtracting the two different
launcher positions the two projections differ by 0.0000077. A
single rounded displacement does not satisfy both readings.

Use the [follow-up protocol](reserve.md) with this design P3.
Reuse two stationary slots, 2 and 3, for the left rail. In the
independent level-zero mesh these are unqueried panel controls
Lug2 and Lug3, with no children or assigned vertices. Leave Lug1
alone because it owns seven parts. Keep a direct mount for the
right side. Keep all control labels and every rotation.

| Control | Parent | Local X | Local Y | Local Z |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 0 | -0.84 | 1.5 | 0.7 |
| 3 | 0 | -0.84 | 1.5 | -0.7 |
| 25 | 0 | 1.062671 | 1.686644 | 1.438492 |
| 26 | 2 | -0.157642 | 0.186644 | 0.738528 |
| 27 | 0 | 1.062672 | 1.686644 | 0.010585 |
| 28 | 2 | -0.157642 | 0.186644 | -0.689377 |
| 29 | 0 | 1.062671 | 1.686644 | -1.428241 |
| 30 | 3 | -0.157642 | 0.186644 | -0.728203 |

Use world units in the table. Divide each coordinate by 0.07 then
round once to binary32. In order, take the parent rest position plus
the rounded translation to get each new rest position. Write the
inverse bind as in [the independent encoder](../../../forms/reproduction/reproduce.mjs).
Keep the lower detail model, artwork, joint numbers, all clips and
other controls unchanged. Use the same inputs on every field. Match
all existing readings before assessing new placements. The two
placement observations constrain behavior and do not determine a
unique support design.
