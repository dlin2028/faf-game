# T613 · Retained model and generated action comparisons

For sim-119, an unlisted selector on a retained model leaves a channel unobserved until a binding is verified against this exact generated clip. Earlier comparisons covered older clip digests. Use mixed-119.tsv alongside prior mixed tables. Key it by action group, numeric model slot and the complete generated clip SHA-256. Require the existing retained package verification as well. Do not reuse a pin on a changed clip or package.

The 27 groups cover all 247 unobserved rows across 13 model IDs in the sim-119 summary. They account for 182 group and recording associations in 146 distinct T606 cases. Both sides read the same action path in each case. A load alone does not establish movement, callback or effect selection.

| Previously unobserved slots | Count |
|---|---:|
| Exact signed track | 102 |
| Both sides lack a track | 132 |
| Generated track missing | 13 |

Applying only the new comparison table in memory changes exactly 247 sim-119 statuses. Action records with differences drop from 215 to 196. Totals across 13,012 slots become 8,101 exact, 2,943 shared absences, 1,468 omitted, 482 different, 18 extra and zero unobserved. Rest, query and first-ancestor inventories are unchanged. The same test against sim-92 changes zero statuses. No runtime behavior was changed or newly measured.

## UEL0401

The 50 T606 recording associations for group 170 include firing, travel, personal shield, docking and production tests. T345 isolated the former held firing path through slots 0, 8, 35 and 72. T365 screened destruction selections at the opposite endpoint. T386 identified 24 discrepant activation slots on sim-93. All 83 current model bindings match. The 16 newly pinned slots are 11–17, 39–45 and 68–69. These include the ancestors of slot 38 and 76–82. All 78 bound channels match over 432 frames and the same duration 4165ddde. Five slots lack a track on both sides. Original action track 61 has no case-sensitive model binding. There is no residual group 170 transform difference to isolate. Retain current generated bindings and earlier active and held controls.

## Remaining structural leads

The 13 new omissions are URS0303 group 282 slot 15 and 283 slots 16–18, XEB2402 groups 304 and 305 slots 2 and 6, XRS0205 group 344 slot 2 and 345 slots 2 and 3, and XSS0201 group 442 slots 7 and 8. These are direct children of slot 0. They identify missing inputs only. The other 48 previously recorded differences remain, for 61 residuals across this subset. No direct simulation divergence is inferred.

## Measurement boundaries

The reference reader compared the FAF model with its V2 numeric slot, parent, signed unscaled XYZ WXYZ, and public selector wherever present. It matched reference and generated action tracks independently to the model by exact case-sensitive name in private, then verified all reference channel digests against V2. Track digests cover XYZ WXYZ as little-endian binary32 in frame order. No unpublished selector is needed in the handoff. Numeric action-track order can differ from model-slot order. A reference track index or generated track index of -1 indicates absence.

- mixed-119.tsv is the four-column audit input. SHA-256 is 81939236b20583090921f50d192ddb6afd891ecea0f17e4cbd33ab66f66df919.
- bindings.tsv gives the numeric channel comparison for every newly resolved slot. sources.tsv pins both actions, model, timing and group counts. unbound.tsv lists numeric tracks having no model slot, excluded from the slot counts.
- reads.tsv links T606 recording IDs. Hash each ordered list as UTF-8 rows of recording ID, tab, lowercase replay SHA-256 and LF. Both reference and candidate read lists matched. These were not new engine runs.
- The reference and installed units.nx2 package SHA-256 is edf30919b56870bbcb4302f43a4afca9863becb0ab5284eea51b3ed92e1c5418. The reference units.scd SHA-256 is c23a48d6b47043144baafc4c7f47b5a470392264f1bbaf962896923d58899c26.
- The sim-119 installed manifest SHA-256 is 601fc29e0568f4d7f95f6fa67e370e6fcee33b126dc8311404131912fd3669bb. Existing generated SHA-256 values were verified against spec/forms/sim-119/results.tsv. The sim-92 unchanged control manifest SHA-256 is b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2.
- Input actions.jsonl SHA-256 is dd6de9a4d6ce7859d9275d9375c3b470f506074e575bb93e119ff5b84cb21baf. T606 recordings.tsv SHA-256 is 8a936ddc4461f10af107e3d879a36d6b545dae50096e6cb03b4a0e039a55b178. The reviewer used a local attachments.mjs with an optional detail view, SHA-256 3c32341067098f3ed224c29cf4ea88ff60767dc0364d60094a70dc70118fe8d8. The published baseline at dd84cc0 is fe2dd706a1d801fb3fde8371517870d3ef61c5d6ca00218d8efbde0ddb0d6610. Apply only the additional table to that baseline. The regression checks use the default output.
