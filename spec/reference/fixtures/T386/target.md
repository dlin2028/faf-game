# T386 · Stationary target controls

The UEB4301 target selector is Spinner, slot 2 under root 0. The
[static tests](requirement.md) isolated the target model. The whole
layout restores both shield settings and both probes. Slot 1 alone
does not. Changing 0 alone, 0 and 1, or all except 0 introduces a
further failure with shields initially disabled. Verify 0 and 2 as
a separate treatment, keeping every other input unchanged. Retain
the full corrected model when verifying all sampled controls.

The final-stage land tests also first differ at state 64 in both
settings. The first unequal projectile is 10000002. XSB4202 and
XSB4301 use the Orb selector at 1 under root 0. The two groups,
391 and 395, load AActivate on both probes and both ordinary inputs.
On each model check both locals, using T253 signed XYZ WXYZ and
the observed scale. Preserve names and parents. On each generated
action supply both tracks, replacing Orb in place and adding the
root without altering the clock. Preserve all other geometry and
bindings. Compare model-only, action-only and combined changes,
including individual targets to identify the first differing read.
Include the T385 URB4207 rest change separately. No open action
was observed there. Keep the shooter and shield timing unchanged.
Use uninstrumented and observed jobs. Compare births and all
states, including those between scheduled checks.
