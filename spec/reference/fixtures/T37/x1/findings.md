# X1 construction results

The [frozen X1 model](../x1.tsv) corrected all six directional timing differences and retained all eleven exact calibration scenes. The isolated model matched the three held stationary orders. On the held movement order, X1 alone retained a one-beat delay. **X1 with the unchanged generated walk matched the movement order through beat 270.** Neither X1 condition introduced a new failure against its corresponding prior condition.

## Calibration

The 17 isolated X1 trials and the additional X1-plus-walk trial on the travel recording matched the reference on 2,428 states, 60 scheduled checks, 2,428 views and 11,479 ordered entries. Across the six previously failing cases, X1 restored 386 states, six checks, 386 views and all 790 differing entry keys. The previous 760 differing unit samples and 380 differing resource samples also match.

## Independent checks

The assessor declared the [four held inputs](inputs.tsv) with the original primary cases. They ran after the X1 digest was fixed and all calibration comparisons passed. Each held scene used a fresh live recording, plain reader, empty mount and isolated prior model. The walk and both model-plus-walk variants ran only when the reading trace showed walk data access.

The table gives the first structure creation beat. A dash means the walk was unread, so that condition did not run.

| Case | Structure | Reference | Prior alone | X1 alone | Prior with walk | X1 with walk | Stop |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| north | XSB0101 | 55 | 55 | 55 | - | - | 135 |
| oblique | XSB0101 | 57 | 57 | 57 | - | - | 140 |
| slant | XSB1101 | 55 | 55 | 55 | - | - | 145 |
| stride | XSB0101 | 155 | 156 | 156 | 156 | 155 | 270 |

On stride, all seven conditions showed movement on ticks 53 through 153 and Building at 154. The reference and walk-only controls created the factory and acquired focus at 155. The two isolated models and the prior model with generated walk did so at 156. For each delayed condition the first state, view and entry differences occurred at 155. First resource use and positive progress moved one tick later. The two scheduled check failures were at 200 and 250.

The X1-only condition preserved all 235 failed entry keys and their values from the prior isolated model. Through 270 it differed from the reference on 116 states and 116 views. The X1-plus-walk condition restored all 235 keys against the earlier pair and matched every measured channel. The data show an interaction on this trial. They do not establish a general cause for movement errors.

## Evidence

The [comparison table](comparisons.tsv) adds X1 measurements on the original recordings and all conditions on the held recordings. Its 37 plain readers and their 37 observers agreed on 6,017 states, 138 checks, 6,017 views and 28,931 ordered entries. Each reader matched all 5,334 registry positions. The four held live controls and their plain readers agreed on 694 states and 15 checks. Only the two movement cases consumed the walk. The other 19 scenes omit the X1-plus-walk condition.

These files extend the [T37 tables](../methods.md). For the x1 and x1walk arms, [parity](parity.tsv) compares the new model against the previous model with the same walk provider. A new failure is an entry key that matched the reference before the change and differs afterward. The union of keys can exceed either run's entry count when creation shifts by a beat.

Run `node --test facts.test.mjs` in this directory within the spec. The [validator](facts.test.mjs) checks the parent and extension tables, proposal identity, declared inputs, observation pairs and regression counts. To reproduce each declaration digest it joins the header and data rows with line feeds and terminates the last row with CRLF. The tests use only the screened spec. A native repeat still requires the assessor's private setup.

The results cover construction on the synthetic field through the stated stops. Combat and the opposite-seat recordings require separate comparisons.
