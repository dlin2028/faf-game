# FAF 3840 project guidance

Read [the compatibility goal](spec/GOAL.md) before planning work. Include its
[attachment measurement guidance](spec/GOAL.md#simulation-critical-attachment-transforms)
in relevant reviewer and implementation assignments.

- Specification agents may inspect the original game, code and data read-only.
  Supply exact functional measurements, including per-phase and per-tick
  attachment positions and rotations where the simulation uses them.
- Implementation agents may use those measurements directly from the
  specification. Keep original game code and raw assets out of the handoff.
  Implementation agents must not inspect original game code.
- Document the source and scope of any proposed restriction. Distinguish
  user instructions, applicable requirements and demonstrated technical
  constraints from design preferences. Keep an experiment's choices local to
  that experiment. Correct unsupported restrictions when encountered.
