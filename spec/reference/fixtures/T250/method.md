# T250 · Paused opening during loading

After the first URL0105 boarding correction, A03's next mismatch
at beat 9815 is the contact of UAL0105 boarding UAA0107. The
existing carrier socket and the corrected static passenger
controls agree between readers. At the first script observation
with a new parent the contact still reports the prior pose. Check
the next position and signed quaternion as well. Reproduce using
the [T249](../T249/method.md) prefix procedure on A03 and A29.

Both probes observe the opening controller at time zero. It is
held even when the displayed rate is negative. An unbound
root and a constant binding equal to its rest orientation can
differ because the reader computes a relative transform using
binary32 arithmetic. Preserve precedence 1 and the active
binding. An independent pose generator supplies the visual
parts. The carrier's local seat remains unchanged.

[Passenger](passenger.tsv) stores observed body XYZ and WXYZ
followed by world XYZ, direction and derived WXYZ, all as
binary32 words. Use the same signed calculation for each
independent measurement. The attached windows are 9815–9824
on A03 and 3294–3299 on A29, entity 00200002 and 00600008
respectively. Check slots 0 and 6. The A08 water read uses
0, 6 and 8 at 4001. Confirm all 35 positions and directions.
Some earlier settling samples are unexplained by direct
composition of the contemporaneous body and controls. Do
not infer coverage of those samples. Repeat the uninstrumented
recordings before crediting a change.
