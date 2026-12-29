# T385 · Correction after the first combined comparison

This supersedes the retained-action assumption for groups 65 and
232 in [the pilot](requirement.md). Renaming the model selectors did
not restore either clock. Both ordinary recordings and both probes
show two successful reference accesses and zero candidate accesses
to the respective action. The timing field in actions.jsonl is
missing for both. The model and action provider must be established
independently. Neither action is in the sim-93 inventory.

In industry-beach-1-p, the first unequal clock on entity 4 occurs
at script tick 14. Expected time 0.0027777780778706074 and duration
1.6666666269302368 both read as zero in the candidate. The same
comparison is required on the second beach route. Preserve the
trials with the unsuccessful name transfer separately.

Use [the positive read table](missing.tsv) to select two generated
actions with 51 frames and duration bits 3fd55555. Apply the 16
UAB3102 AOpen and 25 URB3202 AUpgrade controls in ascending
numeric order using the existing sim-93 names. Keep the UAB3102
rest correction. Retain the exact installed URB3202 model. Reject
a missing slot, wrong parent or scale, unconfirmed file or
different channel digest.

A standalone diagnostic may add only the measured action for a
source in the tested industry job set. Require the exact generated
path, byte count and digest. Reject a mixed family or absent base
model. Keep the installed tree unchanged. Compare each beach route
again and combine its result with the remaining unchanged trials.
The installed milestone must execute the complete set afresh.
