# URL0001 bearing for early starts

The rear bearing gives the most exact first-active observations in this comparison. The level bearing preserves more earlier stationary turns. The two candidates use different horizontal placements. Neither changes the ordinary controls, selectors, hierarchy, geometry or animation resources.

## Construction

Keep the current body, torso, head and center turret chain in slots 0, 2, 5 and 7. Retain the torso height of 7.287500381469727 model units. Use world units for the other offsets below. Divide by 0.16 and round once to binary32. Both candidates use a collar tilt of 8d and a lens tilt of −5d, where d is 2 to the power of −25. Store each local rotation as (1, tilt, 0, 0). The body and torso have identity rotations.

| Candidate | Slot | X | Y | Z |
| --- | ---: | ---: | ---: | ---: |
| Both | 0 | 0 | −0.0000036 | 0 |
| Level | 5 | 0.02811999 | 0.48700335 | 0.08353993 |
| Level | 7 | −0.03141442 | 0.09105341 | −0.05602047 |
| Rear | 5 | 0.0316 | 0.48700335 | −0.07517976 |
| Rear | 7 | −0.0348944 | 0.09105349 | 0.10269924 |

The body sits slightly lower. Shift every joint's rest position accordingly before fitting the collar and the lens. This keeps each inverse bind consistent with its local transform. The shift also changes the nominal world height of unrelated attachments on this model. Their native effects remain unknown.

## Why the third height adjustment matters

At a unit height of 100, the measured beam is about 1.454 binary32 steps above the nominal 101.74405324. The existing torso displacement of 1.1660000085830688 rounds up by 0.046875 steps when added to 100. Two more additions of ordinary local displacements can round up by at most one further step in this range. Varying the collar height alone cannot account for the measured difference while keeping the low-elevation offset. A small change at the root gives one more independent rounding. A compensating collar shift keeps the low-elevation observation intact. Both candidates match all observed heights and all four signed orientation components.

The level bearing retains the forward horizontal placement. For the rear bearing, test horizontal seats within 0.04 and 0.10 world units of the torso axis, at 0.00002 intervals. Compensate at the lens to keep the net sideways and forward displacements near −0.0032944 and 0.0275195. The seat near (0.0316, −0.07518) preserved the original nine stationary results and all earlier starts. Fine adjustments to the two offsets favor ordinary starts. Reversing the tilt order was unnecessary. A small extra transverse shift at the base failed to improve this option.

## Public measurements

Both new candidates use all three T27 tables for calibration. The older forward candidate was fixed before the angles observations became available. Treat the two new candidates' results as training predictions. All counts exclude spawn and movement. The four moving poses reject each stationary prediction.

| Design | Earlier starts | New starts | Earlier active | New active | All active | Distinct pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| sim8 | 6/11 | 2/16 | 65/128 | 5/48 | 70/176 | 35/78 |
| Forward | 11/11 | 5/16 | 120/128 | 15/48 | 135/176 | 63/78 |
| Level | 11/11 | 7/16 | 120/128 | 21/48 | 141/176 | 65/78 |
| Rear | 11/11 | 14/16 | 104/128 | 42/48 | 146/176 | 64/78 |

At beats 1, 2 and 3, rear misses `a06` in Z and `a16` in X. Each coordinate is one binary32 step high. All 16 beat-zero observations show the expected initial origin in both published arms. The stationary model does not predict spawn behavior. Repeated poses on idle beats are not independent evidence.

Relative to forward, rear loses 18 exact earlier observations and recovers two at `headings` beats 61 and 62. The losses are `headings` 5, 6, 21 and 22, `offsets` 38, 39, 42 through 45, 54 and 55, and `plane` 19, 20, 35, 36, 39 and 40.

## Selection

Choose the level bearing, designated F3. The [portable observations](../reference/fixtures/T27/outcomes/README.md)
include the comparison to earlier starts and the unused tests. The rear
candidate, F4, regresses on the withheld stationary turns and on the
short player-count fixtures. F3 preserves the earlier agreements and
improves the additional cases without requiring input-specific selection.
Implement a single static hierarchy for all positions, factions of other
players, headings, start conditions and recordings. This is an incomplete
fit.

The isolated F3 candidate changes only the two URL0001 levels of detail
out of 1,695 generated resources. The [construction origin](2026-12-26-construction-origin.md)
supplement subsequently moves the reference point of direct children
and walk keys. Test the two changes in combination before adoption.
Keep the historical zero-height control separate. Run the provider's
model tests to check the independent construction and the predictions
against [published starts](../reference/fixtures/T27/beam/measurements.md).
