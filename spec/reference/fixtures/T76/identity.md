# T76 · Which objects still differ with C12?

The [identity screen](protocol.md) found **2,169 differing updates on 48 objects** in the first three FAF 3840 recordings through beat 60. The fourth recording matched across all five measured files. The [controls](controls.md) separate the observed relationships below from tests of particular input files.

## Ordinary readers

R used reference data. S used sim-30. C used [T75](../T75/README.md) proposal C12 ahead of sim-30. Series 1 paired R and C. Series 2 paired a fresh R and S. Each R repeated all five files and matched the [T06](../T06/samples.tsv) states and computed checks through beat 60. The final4 R and S files also repeated [T74 R and F](../T74/streams.tsv).

| Recording | Entries through 60 | S differs from R | C differs from R | Restored by C | Changed again and still different |
| --- | ---: | ---: | ---: | ---: | ---: |
| final1 | 15,530 | 1,031 | 1,027 | 4 | 288 |
| final2 | 15,036 | 467 | 131 | 336 | 0 |
| final3 | 17,102 | 1,123 | 1,011 | 112 | 0 |
| final4 | 12,424 | 168 | 0 | 168 | 0 |

All entry keys and their order agreed. C restored 620 rows and lost no previously equal row. On final1, IDs 93, 94, 97 and 98 agreed with R at 5 and differed from 6 through 60. Their 220 later differences plus 13 for ID 116 and 55 for ID 117 account for all 288 third values. The [key intervals](identity-keys.tsv) give inclusive beats for all three comparisons. The `birth` column marks a creation record. The `e` and `n` lanes count entity updates and unit updates separately. The other lanes agreed.

The [state and view differences](identity-endpoints.tsv) begin at 5 and continue through the last recorded row for S on every field and C on final1 to final3. Their computed checks agree with R at 0 and differ at 50. Only [final3](../T59/a29-coverage.tsv) lacks the stored report at 50. Its S and C readers both exited 0 despite this difference. Across [16 ordinary readers](identity-runs.tsv), five reported one mismatch and exited 1. Eleven exited 0. All reported no crash and no natural end. The live fields stopped at beat 60. The [later rows](identity-coverage.tsv) add 12 states and 13 views per recording except final3, which adds three states and four views. There is no later scheduled check.

## Observations

Series 3 repeated R and C on the first three fields. All six readers matched their own series 1 [files](identity-streams.tsv) in full. All 96 scheduled lookups per provider returned the requested object. The two providers gave identical [observations](identity-objects.tsv). The 51 remaining changed keys include both lanes for IDs 113, 114 and 115 on final1. IDs below are decimal and local to one recording.

| Recording | Object or relationship sampled at tick 50 | First changed beat | Differing rows through 60 |
| --- | --- | ---: | ---: |
| final1 | XES0307 as launcher of four objects | 5 | 224 |
| final1 | XEA0002 ID 118 and objects launched by 112 and 118 | 5 | 100 |
| final1 | UEL0401 parent chain including unit 131 | 5 | 185 |
| final1 | UES0401 parent chain | 5 | 166 |
| final1 | UEB0304 as parent | 5 | 56 |
| final1 | IDs 70, 104 and 113 through 117 | 6 | 296 |
| final2 | UAA0310 as launcher and as parent of UAA0303 ID 125 | 5 | 75 |
| final2 | UAL0401 as launcher | 5 | 56 |
| final3 | URB4201 as parent of two objects | 5 | 112 |
| final3 | URL0402 as launcher | 5 | 56 |
| final3 | XRB2309 ID 97 | 5 | 56 |
| final3 | URB0304 as launcher of 18 projectiles | 6 | 740 |
| final3 | URL0001 ID 0 as launcher | 12 | 47 |

On final1, the two XEA0002 handles differ. Only 112 matched the creation list. Unit 118 reported XEB2402 as parent, and its own update and a second launched object first differed at 39. IDs 114 and 115 reported themselves as parents at tick 7 and XEB0204 at 50. ID 116 changed from itself to UEL0301_ENGINEER. ID 113 reported itself both times even though its unit updates differed on three beats when XEB0104 also differed.

On final3, ID 97 reported parent 268435456 at 5 and itself at 50. The URB0304 projectiles each reported themselves as parent and ID 84 as launcher. Pairs first differed at 6, 10, 11, 16, 17, 23, 28, 32 and 36. The URL0001 object existed at beat 0 and differed only from 12 through 58. Every sampled enabled flag was false. A dash indicates no value. Status between samples remains unknown.

## Evidence boundaries

The [input hashes](identity-inputs.tsv) pin the ordinary reader, field, sim-30 manifest and both generated C12 models. The model hashes were measured after the trials. Positive operations independently identified the winning paths. C read UEA0001 alone from C12 on final1 to final3 and both UEA0001 and XSB2301 on final4. C and S had identical receipt hashes on the first three fields despite different outputs. A receipt alone cannot identify the overlay.

The [name hashes](identity-names.tsv) cover sorted unique lowercase residual paths with forward slashes and a leading slash. They agree with the [T06 data inventory](../T06/access.tsv). The five stream and receipt hashes cover exact file bytes. Observation hashes cover the tab-separated data rows for each field in order, without the header. Both names and observation rows use UTF-8 and a final LF on every line.

Run `node --test identity.test.mjs` in this directory to check the screened records and prior fixtures. The test cannot regenerate private streams. These local measurements identify candidate relationships. File causation requires separate interventions. Match outcomes, replay interchange with an independent peer and live service access remain outside this test.
