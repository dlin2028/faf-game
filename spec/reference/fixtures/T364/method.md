# T364 | Additional loaded naval death actions

Take the positive death and naval rows in T360 S43 and S53.
Recheck the source archive, native SHA256 and count of full member
reads against the original reader. Exclude stat events and candidate
reads. loads.tsv has 142 reads across 39 job and path pairs, covering
29 distinct paths. observed.tsv adds six previously unobserved paths
to T359, including T363 group 176 once. Compare against sim-92
manifest b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.

The watch slot defaults to root 0 on all these ships. Signed model
rests and parents match at every slot. Check each action against
T254 by exact group, path, frame count, duration bits and binding
on the same numeric slot. Hash signed local XYZ WXYZ per key in
binary32 little-endian order, retaining zero and quaternion signs.
paths.tsv lists every comparison before T363. A loaded file does
not prove activation at a particular beat or a divergence.

Keep T363 separate. S43 has no further different watched root.
S53 reads five more actions with unequal watched roots, groups 101,
175, 314, 316 and 441. Apply inputs.tsv with values.tsv in T272
format. Expand singleton components to all frames. Use the same
root transform and seabed procedure as T363 with the selected
action's own frame count, duration, scale and actual signed rate.
Keep alternate choices distinct. The five isolated generated files
in five.tsv match all 3,603 signed root keys. No other binding
changes. Append the 64 mixed-93.tsv pins once alongside the
separate T363 pins. Groups 314 and 316 use generated models and
need no mixed pins.

Groups 99, 101, 178, 179, 441 and 442 have 84 omitted moving child
channels in total. They cannot move their own parent. They may
affect random-number consumption when the sinking thread selects
a child for an effect at the water surface. Keep them separate
until actual affected slots and phases are identified. Confirm
the specific first unequal operation and rerun both ordinary
recordings before assigning gameplay impact to any of these leads.
