# Early field revision

The checks on the first three T23 recordings detected changed terrain and
save files in sim-8. The full Atlas retest changed rally markers and
surface presentation after those recordings were made. Do not compare a
fresh field revision as if it were the same input.

Keep the normal seven Relay retests. For cases 001, 002 and 003 only,
take the project's own versioned map folder from sim-5, pinned to
manifest `edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503`.
Verify every file in the selected folder against this manifest. Mount
that folder at its existing virtual path in a private input profile
before the sim-8 content root. Check the descriptor identity in the recorded setup, verify positive
terrain, save and script operations and require sim-8's registry. This isolates
the effect of changing the provider while holding the local field at the
recorded revision. Leave both installations unmodified. Report these
three as historical field controls, separate from the new live pairs.
