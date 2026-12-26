# Testing stationary bearing changes

Use the method in [T27](README.md) and the new field results in
[the synthetic study](beam/protocol.md). Freeze each proposed design
before comparing it with a private recording. Hold the earlier profile
constant for that comparison. Change only the generated URL0001
level-zero model on two inputs, the reference control and sim-8
(including the generated walk animation). The latter is a run with
the real provider, so the unchanged animation should load from the base
profile whenever requested. Verify the generated model's digest on
both sides of playback. Do not use a recording, a scenario or per-case
error to choose any design parameter.

First compare the nineteen short tests in [runs.tsv](runs.tsv), then
T03 to a natural end or input exhaustion. For each test verify the
same replay, registry order, stock map access, first changed state and
scheduled check vs reference. Retain the counts and both end beats.
A recording that ends early is missing the rest of the interval. Count
those missing samples separately and together with all failures. Do
not count a missing tail as any observed first-state match. Confirm
previous agreements before replacing a candidate. Recheck the synthetic
trials and unused inputs separately.
