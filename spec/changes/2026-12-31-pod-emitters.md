# T577 · Pod damage emitter ancestry

[Repeated damage](2026-12-31-pod-repeat.md) selected XEA3204
exhaust slot 5 at tick 373. The [airborne case](2026-12-31-pod-airborne.md)
selected the same slot again at 633 and selected its parent
1 twice at 635. The installed sim-115 gives the wrong world X
at slot 1 on the first sample of the selected route at 373.
The three ordinary recordings remain aligned.

Start with the installed provider. Keep the generated model's
existing names, original design, scale and LODs. In a disposable
first test replace only the local pose of slot 1 relative to 0.
In a second test also place slot 5 under 1, using the exact
[screened local values](../reference/fixtures/T572/controls.tsv).
Use XYZ and WXYZ in their listed order, preserve signs, and
rebuild world rest from parent and local in slot order. Runtime
scale is binary32 0x3c343958. The paths 0–1 and 0–1–5 use
the body and no extra local animation or construction controls.

At the same seed repeat T572, T575 and T576. Require the
first test to repair the parent and expose any remaining child
error, and the second to match both routes, including direction.
Keep repair, deployment, attach and replacement events, the
arm chain, all five hit amounts and every check in scope.
Reject a wrong parent, altered local or duplicate selection.
Do not infer a right to credit a mirrored route. The two
other slots, 3 and 6, need independent observations.
