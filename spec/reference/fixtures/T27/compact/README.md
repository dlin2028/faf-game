# T27.4 F6 model and walk

**F6 passed 27 of 33 synthetic trials in full, up from 17 for F5.** Every trial that passed with F5 still passed with F6. All 132 startup states matched the live controls, clearing 30 earlier failures. Six trials still differ, including one withheld trial.

| Model alone | Trials | Full passes, F5 to F6 | Failed states, F5 to F6 | States fixed | States newly failed | Failed checks, F5 to F6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Shared | 11 | 7 to 7 | 195 to 182 | 13 | 0 | 4 to 3 |
| Withheld | 6 | 4 to 5 | 73 to 33 | 44 | 4 | 1 to 1 |
| Additional | 16 | 6 to 15 | 515 to 47 | 468 | 0 | 10 to 1 |
| Combined | 33 | 17 to 27 | 783 to 262 | 525 | 4 | 15 to 5 |

**All four new state failures occurred while stationary in one previously failing withheld trial.** Each preceded the first move and coincided with a newly failing beam transform. The published commander position and orientation were identical to the preceding beat in all four cases. Three were also unchanged on the next beat. One preceded a change on the next beat. The walk produced the same four failures. No new scheduled check failed.

Across 1,977 states, the model change altered 580 published beam positions. It corrected 519, introduced five differences and changed 56 positions that still failed. The fifth new beam difference fell on an already failing state. Beam rotations stayed identical between models. The commander transform always matched the live control.

## Walk comparisons

The 15 confirmed walk readers covered 1,023 states and 32 checks. Both paired runs used the same walk. F5W to F6W raised full passes from 8 to 10 with no losses. State failures fell from 320 to 215 with 109 fixes and four additions. Check failures fell from six to four. The model change altered 216 published beam positions in these runs, with 103 fixes, five additions and 108 changes to existing failures.

Adding the walk to F6 changed 207 beam transforms, 209 states and four checks. Each changed observation already failed. The walk affected both position and rotation without clearing or adding failures. T09 still diverged from the live control at beat 55 in all four runs. Comparing F5 and F6 directly, the first different T09 beam occurred at 85 with the model alone and 55 with the paired walk.

## Method and validation

Each model ran alone over the original synthetic recordings, using the ordinary dependency for walk requests. Only trials with confirmed reads received an additional run mounting the matching generated walk. A read may occur during shutdown. The read alone cannot establish a walk effect during play.

The observer checked the model and walk digests, the recordings, the 5,334-entry registry, the reference reader against the live prefix, and agreement of clean and diagnostic readers at focus -1. Counts end at each original live stop. Checks occur every 50 beats including beat zero. The native reader's mismatch count can differ from the full prefix comparison. A full pass requires all live state hashes and checks to match. All F5 and F5W run counts were checked against the earlier transfer.

`models.tsv` records the identities. The two run tables and two comparison tables keep anonymous withheld outcomes separate. `summary.tsv` and `selection.tsv` each contain three splits and an overlapping total marked `all`. The selection table classifies added state failures by the incoming commander transform, treating beat zero separately. Its `new_beam_overlap` counts state additions that also have an added beam difference. These classifications were measured privately. The portable validator checks their totals and bounds.

The comparison tables count failures against the live control as `previous_bad` and `current_bad`. Direct changes include fixes, additions and `changed_bad` where both observations fail but differ from each other. The first-change columns show beat numbers with a dash for no change. Startup covers state beats zero through three. Beam components count three position and four quaternion fields separately after binary32 conversion.

Run `node validate.mjs` and `node --test validate.test.mjs` in this folder. They check table digests, trial and walk coverage, per-trial arithmetic, consistency across pairs and aggregate counts. Repeating the native measurements requires the private recordings.
