# T457 · Construction-time structure effects

See the [creation procedure](../../../changes/2026-12-30-structure-consumers.md)
and [binding requirements](../../../changes/2026-12-30-structure-bindings.md).
The [reference pair](pair/T457a.md) confirms the 101 requests and
125 endpoints before the constructor returns. Six endpoints use
numeric root selectors. The remaining 119 use case-sensitive names.
Read the [direct samples and composed frames](pair/stages.tsv)
together with the [scaled controls](controls.tsv). Preserve independent
scales where two models use the same selectors.

In the [sim-100 comparison](comparison.tsv) the first difference
is the X component of BlinkyLight01 on URB1301 at tick 5, request 7,
slot 6. The ordinary and observed runs each match 101 states, three
checks, 101 views and 1,412 entries. The observed run differs at 471
of 520 numeric samples and 118 of 119 named points. The six numeric
root calls and the request for URB1301 slot 1 match.

Changing only [five primary models](intervention.tsv) with the same
independent geometry restores all 589 observations. Neither arm
has a live-state divergence. Post-limit view and entry counts still
differ. This comparison covers a fixed placement at identity heading.
No action load or animated contribution was observed.
