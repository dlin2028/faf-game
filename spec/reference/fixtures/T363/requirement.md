# T363 · Destruction of UES0201 on a shallow shelf

S43 within T360 supplies a positive read of group 176. The trial uses the T360
recording and the same exceptional stock map mount. Compare the installed
sim-92 control against a diagnostic overlay containing just the generated
`/units/ues0201/ues0201_adeath02.sca`. Do not distribute either the field or
the capture. Retain sim-92, its generated model and groups 174 and 175.

Bind the sole gameplay channel to the generated UES0201 root at slot 0.
It has no parent. Keep the model scale, frame count 1329, duration with
binary32 bits `41b11111` seconds and controller timing. Read the signed XYZ
in local model units and WXYZ unit rotation lanes in `values.tsv` as binary32
words in increasing sample order. Serialize through the ordinary independent
action writer. Reject a different owner, binding, read, sample count, duration,
nonfinite value, nonunit rotation or signed row-major digest. Use only the
screened channel. Let the engine apply scale, interpolation, body transform,
water checks, effects and release. Never branch on recorder, time or terrain
in the provider.

The order matters. At rate 1 with all 39 slots enabled, compare the previous
completed root world Y less 0.2 with the seabed. In S43 the measured test
quantity goes from 15.145158767700195 to 15.056400299072266 across advances
80 and 81, crossing the floor at 15.076166152954102. Expect wreck creation on
advance 82 at state 19723 and release of 2097194 on 19724. The earlier provider
remains above the floor even at its endpoint and emits that wreck 142 beats
late. Check that reverting only this channel reproduces the late wreck.
Compare every ordinary state, scheduled check, final beat and per-army result.
Record later divergences separately even if this first event is recovered.
