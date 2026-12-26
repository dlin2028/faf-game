# Reading the T27.4 observations

The `sim8` arm changes one file, `/units/url0001/url0001_lod0.scm`, with SHA256 `0e58f9873f25133c6b30304cf3267cc59fe475d5e8c9c79bdab91ac622d5d720`. The reference arm uses an empty directory in its place. Both arms mount each synthetic field ahead of the same dependencies. The server and ordinary reader match the T03 executable pins. The T09 packet reader has SHA256 `d3cd367a95a378cb992e1fb4b23ef86b7fea3e0869470c4170bd09bb87fb5567`.

## Trial inputs

Each record in `plans.json` specifies the trial, the height rule `[base, dx, dz]`, the second army's start `[x, z]`, the actions and the inclusive stop beat. The ground height is `base + (dx*x + dz*z)/128`. Each action contains a relative WaitTicks argument, x, z, a yaw angle in degrees and an optional quaternion sign. A null angle requests IssueMove. Zero skips the wait. Use the yaw half-angle for the sine and cosine in T09's Warp call. The `t09` trial always uses the existing actions.lua verbatim. Empty action lists otherwise request ordinary startup.

The terrain grid changes by whole quantized height increments. Use the published unit height in the observations. Slopes can change the unit height after the marker start.

## Reading the tables

* `training.tsv` contains the first seven trials and the full original T09 sample. `supplement.tsv` adds four ordinary starts. `orders.tsv` separates the last sample before displacement and the first moving sample on three ordered moves. The two T09 move rows per arm at beat 55 also appear in the training table.
* The first active beam appears at beat 1 on every field. The first Warp affects different beats. The immediate placement in `headings` affects beat 1. The delayed placement in `offsets` first affects beat 2. The first `plane` placement affects beat 7. A `warp` sample is at a scripted placement. It can also occur on subsequent beats if the quaternion varies. `stationary` denotes an unchanged horizontal location. Do not assume identical rotation on adjacent beats.
* `headings` has no scripted move. Its first unscripted horizontal motion appears at beat 64. Only beats through 62 appear in the training table. The full interval remains in the summary.
* `overview.tsv` counts whole live intervals. The two animation counts cover all disk reads by each replay for the unit through shutdown. They cannot identify a specific request beat. Extra states and checks refer to the uninstrumented replays. A dash means no difference in the corresponding column. The replay digest alone cannot identify the field. The synthetic files are separate inputs.

## Findings on the disclosed trials

The eleven ordinary reference replays agree with all 785 live states and 24 scheduled checks. Within each arm the packet reader agrees with the ordinary reader. The generated model changes 481 published states and 8 scheduled checks. Each changed view differs only at `e 50100000`. All commander transforms agree. The beam's current transform differs on 473 beats. Treat the remaining eight entry differences as differences in the public entry digest. The current transform alone does not explain every changed digest.

The `neutral`, `raised` and `slope` starts agree. The `edge`, `large`, `idle` and `ground` starts differ from beat 1. On `large` the reader reports zero mismatches despite a different independent check at beat 50. T09 first differs on movement at beat 55. These observations concern synthetic fields only.

## Sixteen independent starts

Use `angles.tsv` for the complete second series, once only. Files whose names include a range such as `angles-a01-a08.tsv` are earlier subsets. The protocol and inputs are in `angles-protocol.md` and `angles.json`. The table `angles-startup.tsv` counts beats 0 through 3 separately. The table `angles-overview.tsv` covers the full interval through beat 52.

All 16 starts preserved the requested position throughout the first four packets. The reference reader reproduced all 848 live states and 32 scheduled checks. Both packet readers matched their ordinary readers. No commander changed horizontal position through beat 52. No initial unit transform differed.

The isolated sim8 model changed 44 of the first 64 states. It changed 43 current beam transforms in that interval. Fourteen starts first differed at beat 1. Trial a13 first differed at beat 2 in qz. Its beam transform agreed again at beat 3 while the entry hash still differed. Trial a01 first differed at beat 6. It had other changed entries from beat 7. Keep that later activity separate from the first four packets.

Full intervals produced 826 state differences and 16 failed checks. The reader itself reported only one mismatch. Use the separate scheduled checks for all comparisons.
