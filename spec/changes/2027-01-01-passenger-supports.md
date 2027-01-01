# T668 · Follow the complete supported limb at both ends of the trip

The release-only leg placement trial and the complete trial in
[T666](2027-01-01-passenger-placement.md) both clear the upper joint
observations. Preserve that result. To distinguish their effects on
the actual lower chain, replay the two early [T663](2027-01-01-incoming-landing.md)
scenarios again with ordinary and observed arms. Keep all gameplay
commands, seed, order, identities, quotas and beats unchanged.

In observed cases take the sorted union of the target and T666 leg
paths for each rider. Sample every ancestor's world XYZ and forward,
without guessing roll. Add polls from tick 40 through 115 inclusive
and retain the existing polls and callbacks. This captures attachment,
animation onset, signed progress and the held pose. Timestamp these
against the live TransAnimation clock. Preserve the original weapon
selection, health and damage observations.

Verify ordinary/probe neutrality first. Compare unmodified sim-127,
the T666 lower-chain change on release only, and the full trial. Count
per-slot differences on attachment, fold, hold, release and thereafter.
Verify the full lower chain on the same recordings before crediting the
14 additional fold changes. Distinguish changes to an observed limb from
changes to a selected target or a native state. If any new discrepancy
survives, report its first marker and side. Reject wrong ancestry,
duplicate points and missing sample intervals.
