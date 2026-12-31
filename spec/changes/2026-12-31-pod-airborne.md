# T576 · Damage on the next airborne station pod

Continue [T575](2026-12-31-pod-repeat.md) without new units or
orders. In T575 the second lifetime was gone at 379 and the next
XEA3204 first appeared at 627 while unattached in Air. The target
was already fully repaired. Check that the third lifetime remains
detached during the five-hit sequence at ticks 632–636. Retain
the third handle until destroyed and record any later lifetime.
All inputs and expected health bands follow T572. Use a single
observer per lifetime with no callback from another lifetime.
Do not force slot choices. An absent or attached pod at a planned
hit invalidates the control.

Require identical input and observation prefixes to T575 through
631, in each arm. Reuse its remaining checks through 900. Report
the exact selected route of each emitter, its time, measured body,
world XYZ and forward and composed WXYZ. Keep slot 3 and its
descendant 6 open unless a request reaches them.
