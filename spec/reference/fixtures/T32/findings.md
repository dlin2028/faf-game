# T32 recoil request on sim-10

The reference resolved `Barrel_L` at **slot 20** on `uel0303`. Sim-10 missed it.
The [recorded failure](requests.tsv) and the [isolated validity test](model-queries.tsv)
use different APIs. Only the validity test returned a slot.

## Ember Terraces case 006

The server and reader each logged one missing `Barrel_L` in `CreateSlider` during rack recoil.
The T16 observer recorded the same error at argument 2 under the actor rule.
The observer supplied no blueprint ID. Its model basename matched only one loaded path,
`/units/uel0303/uel0303_lod0.scm`. Only `uel0303` in [T06](../T06/actors.tsv) uses this model.

The [three readers](playback.tsv) used the same recording, sim-10 manifest,
generated field and focus of -1. Each read the model once. The original reader,
T16 observer and T16 ordinary reader agreed on the ordered registry, all 11,054
states, 222 scheduled checks and the warning counts. Each ended with no native
mismatch. The original reader used a different executable from the T16 pair.

The [original trial](trial.tsv) failed. All 11,052 live states and all scheduled
checks matched playback. The recording included 221 ordered reports and omitted
the report at beat 11,050. The failure to resolve a selector does not explain
the missing report.

## Isolated test

The [four controls](controls.tsv) used the T06 final1 recording and focus of -1.
The two observers used the same independent field and registration script.
Each observer called `IsValidBone` once on the identified unit with the exact
failed argument. Each native lookup agreed with the logged Boolean and the
positive model read. The [target](targets.tsv) row preserves the sim-10 miss.

Each observer matched its own ordinary reader on 5,334 registry entries,
61 live states and two checks. The [first differences](runs.tsv) between providers
were state 5 and check 50. The short controls all reported `ended=False`.
Both reference runs reported zero native mismatches. Both sim-10 runs reported one.
The test establishes a lookup result. Recoil behavior and subsequent requests
need separate playback and fresh game tests.

Run `node validate.mjs` from the T32 fixture directory to check the tables.
