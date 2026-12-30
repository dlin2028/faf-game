# T448 · Wreck removal on the first stride

[Generate](../../../changes/2026-12-30-foot-contact.md) each pair with the
same build and assist orders. [Sim-98 and sim-99](trials.tsv) replay the
same two native files per plan. Each installation used its own manifest
without overlays. [Samples](samples.tsv) binds the load counts, wreck
identity and collision times to each replay.

| Observation | Original | Sim-98 | Sim-99 |
| --- | ---: | ---: | ---: |
| First completion and move order | 632 | 632 | 632 |
| First slot 40 callback | 641 | 635 | 641 |
| Reclaimable 2ff00000 removed | 641 | 635 | 641 |
| Probe callback count | 69 | 64 | 69 |
| Ordinary unequal states | 0 | 2 | 0 |
| Ordinary unequal checks | 0 | 0 | 0 |

The original [entry lifetime](funded/lifetime.tsv) runs from 571 to
641. Sim-98 first differs at state 635 and in the ordinary census
at script tick 636. The transient difference resolves before check 650.
The probe first differs on slot 4 forward X at 601. It locates the
early contact at the affected foot, without giving direct evidence
of the internal damage call. [T447](../T447/S24-15022.md) isolates
the activation contribution in the separate long recording.

All [30 paired samples](funded/timing.tsv) within the observation
window agree with the *next* script pose. Compare the contact's queried
world XYZ separately from supplied offsets. The other 39 callbacks
have no paired sample. Both arms of both installations agree within
their respective pairs through the live limit. Sim-99 matches the
funded reference on both 1,001-state, 21-check runs, including the
57,986 ordered entries per run. Reader tails remain unequal.

The [initial control](pilot/trial.tsv) started construction and
reached only 18.68 percent. A [rejected attempt](blocked.tsv) parsed
no scenario commands despite exit code zero. It receives no coverage.
The [completed trial](funded/trial.tsv) uses regular mass and energy
grants. All references use the pinned scfa-re laboratory. No lobby,
standalone stock-map or unrestricted replay equivalence follows.
